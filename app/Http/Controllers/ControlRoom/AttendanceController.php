<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Guards\Attendance;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\Guards\GuardCoverageAssignment;
use App\Models\Guards\GuardShiftPattern;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Shift as GuardShift;
use App\Models\ReliefBundle;
use App\Models\RelieverRotation;
use App\Models\Shift as ShiftTemplate;
use App\Models\User;
use Carbon\Carbon;
use App\Services\RotaResolver;
use App\Services\Roster\GuardPostSync;
use App\Services\Roster\GuardScheduleService;
use App\Services\Roster\PlannerPostAdapter;
use App\Services\Roster\RosterEngine;
use App\Services\StandbyCoverageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AttendanceController extends Controller
{
    public function markPresent(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'guard_id' => ['required','integer','exists:guards,id'],
            'client_site_id' => ['nullable','integer','exists:client_sites,id'],
            'notes' => ['nullable','string','max:500'],
        ]);

        $guard = Guard::findOrFail($validated['guard_id']);
        if (!in_array($guard->status, Guard::ACTIVE_STATUSES, true)) {
            return back()->withErrors(['guard_id' => 'Cannot record attendance for an inactive guard. Reinstate the guard first.']);
        }

        $date = Carbon::today();
        if (app(RotaResolver::class)->getDayStatus((int) $guard->id, $date->toDateString())['is_off']) {
            return back()->withErrors(['guard_id' => 'This guard is scheduled off today; arrange reliever coverage instead.']);
        }

        $notes = $validated['notes'] ?? null;

        $siteId = $validated['client_site_id'] ?? null;
        [$attendance, $alreadyPresent] = DB::transaction(function () use ($validated, $date, $siteId, $notes) {
            $attendance = Attendance::query()
                ->where('guard_id', $validated['guard_id'])
                ->whereDate('date', $date)
                ->orderByDesc('id')
                ->lockForUpdate()
                ->first();

            if ($attendance && ($attendance->check_in_time || $attendance->status === 'present')) {
                app(StandbyCoverageService::class)->recordCheckIn($attendance);
                return [$attendance, true];
            }

            if ($attendance) {
                $attendance->status = 'present';
                $attendance->supervisor_id = Auth::id();
                if (!$attendance->client_site_id && $siteId) {
                    $attendance->client_site_id = $siteId;
                }
                $attendance->check_in_notes = trim(($attendance->check_in_notes ?: '') . ' Marked present by control room.' . ($notes ? ' ' . $notes : ''));
                $attendance->source = 'control_room_mark_present';
            } else {
                $guard = Guard::with('assignments')->findOrFail($validated['guard_id']);
                $currentAssignment = $guard->currentAssignment();
                $attendance = new Attendance([
                    'guard_id' => $validated['guard_id'],
                    'supervisor_id' => Auth::id(),
                    'client_site_id' => $siteId ?: $currentAssignment?->client_site_id,
                    'date' => $date,
                    'check_in_time' => null,
                    'check_out_time' => null,
                    'hours_worked' => null,
                    'overtime_hours' => 0,
                    'status' => 'present',
                    'check_in_notes' => trim('Marked present by control room.' . ($notes ? ' ' . $notes : '')),
                    'check_out_notes' => null,
                    'backdated' => false,
                    'backdated_reason' => null,
                    'source' => 'control_room_mark_present',
                ]);
            }

            $attendance->save();
            app(StandbyCoverageService::class)->recordCheckIn($attendance);

            return [$attendance, false];
        });

        if ($alreadyPresent) {
            return back()->with('success', $attendance->check_in_time
                ? 'Guard already checked in.'
                : 'Guard already marked present.');
        }

        try {
            event(new \App\Events\AttendanceUpdated($attendance->id, 'Marked present by control room', [
                'supervisor_id' => Auth::id(),
                'guard_id' => $attendance->guard_id,
                'client_site_id' => $attendance->client_site_id,
                'date' => $attendance->date?->toDateString(),
                'status' => $attendance->status,
                'source' => $attendance->source,
            ]));
        } catch (\Throwable $e) {}

        return back()->with('success', 'Guard marked present.');
    }

    public function markCovered(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'client_site_id' => ['required','integer','exists:client_sites,id'],
            'notes' => ['nullable','string','max:500'],
        ]);

        $siteId = (int) $validated['client_site_id'];
        $notes = $validated['notes'] ?? null;

        if (!ClientSite::query()->whereKey($siteId)->where('status', 'active')->exists()) {
            return back()->withErrors(['client_site_id' => 'Select an active site to mark covered.']);
        }

        $date = Carbon::today();
        $dateString = $date->toDateString();

        $createdCount = 0;
        $updatedCount = 0;
        $skippedCount = 0;

        GuardShift::query()
            ->whereDate('date', $dateString)
            ->where('client_site_id', $siteId)
            ->whereNotIn('status', ['cancelled', 'missed'])
            ->orderBy('id')
            ->chunkById(200, function ($shifts) use ($dateString, $notes, &$createdCount, &$updatedCount, &$skippedCount) {
                $guardIds = $shifts->pluck('guard_id')->filter()->unique()->values();
                if ($guardIds->isEmpty()) {
                    return;
                }

                // Inactive guards cannot receive new attendance records.
                $validGuardIds = Guard::whereIn('id', $guardIds)
                    ->whereIn('status', Guard::ACTIVE_STATUSES)
                    ->pluck('id')
                    ->flip();

                $existing = Attendance::query()
                    ->whereIn('guard_id', $guardIds)
                    ->whereDate('date', $dateString)
                    ->get()
                    ->keyBy('guard_id');

                $processed = [];

                foreach ($shifts as $shift) {
                    $guardId = (int) ($shift->guard_id ?? 0);
                    if (!$guardId) {
                        continue;
                    }
                    // Skip dismissed/absconded guards
                    if (!$validGuardIds->has($guardId)) {
                        $skippedCount++;
                        $processed[$guardId] = true;
                        continue;
                    }
                    if (isset($processed[$guardId])) {
                        continue;
                    }

                    $attendance = $existing->get($guardId);

                    if ($attendance) {
                        // Do not override a true check-in/out record.
                        if ($attendance->check_in_time) {
                            $skippedCount++;
                            $processed[$guardId] = true;
                            continue;
                        }

                        if ($attendance->status === 'present') {
                            $processed[$guardId] = true;
                            continue;
                        }

                        $attendance->status = 'present';
                        if (!$attendance->client_site_id) {
                            $attendance->client_site_id = $shift->client_site_id;
                        }
                        $attendance->supervisor_id = Auth::id();
                        $attendance->check_in_notes = trim(($attendance->check_in_notes ?: '') . ' Marked covered by control room.' . ($notes ? ' ' . $notes : ''));
                        $attendance->source = 'control_room_mark_covered';
                        $attendance->save();
                        $updatedCount++;
                    } else {
                        $attendance = new Attendance([
                            'guard_id' => $guardId,
                            'supervisor_id' => Auth::id(),
                            'client_site_id' => $shift->client_site_id,
                            'date' => $dateString,
                            'check_in_time' => null,
                            'check_out_time' => null,
                            'hours_worked' => null,
                            'overtime_hours' => 0,
                            'status' => 'present',
                            'check_in_notes' => trim('Marked covered by control room.' . ($notes ? ' ' . $notes : '')),
                            'check_out_notes' => null,
                            'backdated' => false,
                            'backdated_reason' => null,
                            'source' => 'control_room_mark_covered',
                        ]);
                        $attendance->save();
                        $createdCount++;
                    }

                    try {
                        event(new \App\Events\AttendanceUpdated($attendance->id, 'Marked covered by control room', [
                            'supervisor_id' => Auth::id(),
                            'guard_id' => $attendance->guard_id,
                            'client_site_id' => $attendance->client_site_id,
                            'date' => $attendance->date?->toDateString(),
                            'status' => $attendance->status,
                            'source' => $attendance->source,
                        ]));
                    } catch (\Throwable $e) {}

                    $processed[$guardId] = true;
                }
            });

        $msg = "Marked covered: {$createdCount} created, {$updatedCount} updated";
        if ($skippedCount > 0) {
            $msg .= ", {$skippedCount} skipped";
        }
        $msg .= '.';

        return back()->with('success', $msg);
    }

	public function markAbsent(Request $request): RedirectResponse
	{
		$validated = $request->validate([
			'guard_id' => ['required','integer','exists:guards,id'],
            'standby_guard_id' => ['nullable', 'integer', 'exists:guards,id'],
            'make_permanent' => ['sometimes', 'boolean'],
            'default_off_day' => ['required_if:make_permanent,1', 'nullable', 'integer', 'between:0,6'],
			'notes' => ['nullable','string','max:500'],
		]);
        $makePermanent = (bool) ($validated['make_permanent'] ?? false);
        if ($makePermanent && empty($validated['standby_guard_id'])) {
            return back()->withErrors(['standby_guard_id' => 'Select a standby guard before making a permanent replacement.']);
        }

		$guard = Guard::findOrFail($validated['guard_id']);
		if (!in_array($guard->status, Guard::ACTIVE_STATUSES, true)) {
			return back()->withErrors(['guard_id' => 'Cannot record attendance for an inactive guard. Reinstate the guard first.']);
		}

		$date = Carbon::today();
        $dateString = $date->toDateString();
        if (app(RotaResolver::class)->getDayStatus((int) $guard->id, $date->toDateString())['is_off']) {
            return back()->withErrors(['guard_id' => 'This guard is scheduled off today; arrange reliever coverage instead.']);
        }

        $standby = null;
        if (!empty($validated['standby_guard_id'])) {
            $standby = Guard::query()
                ->whereKey($validated['standby_guard_id'])
                ->where('guard_type', 'standby')
                ->where('status', 'active')
                ->first();

            if (!$standby || $standby->is($guard)) {
                return back()->withErrors(['standby_guard_id' => 'Select an active standby guard.']);
            }
        }

		$attendance = Attendance::where('guard_id', $validated['guard_id'])
            ->whereDate('date', $date)
            ->orderByDesc('id')
            ->first();

		$notes = $validated['notes'] ?? null;
        $scheduledShift = GuardShift::query()
            ->where('guard_id', $guard->id)
            ->whereDate('date', $date)
            ->whereNotIn('status', ['cancelled', 'missed'])
            ->orderBy('start_time')
            ->first();
        if (!$scheduledShift && $attendance?->status === 'absent') {
            $scheduledShift = GuardShift::query()
                ->where('guard_id', $guard->id)
                ->whereDate('date', $date)
                ->where('status', 'missed')
                ->orderBy('start_time')
                ->first();
        }

        $relieverRotation = $guard->guard_type === 'reliever'
            ? RelieverRotation::query()->where('guard_id', $guard->id)->whereDate('date', $date)->first()
            : null;
        $guardPattern = ($guard->guard_type ?? 'permanent') === 'permanent'
            ? GuardShiftPattern::forGuardOn((int) $guard->id, $dateString)
            : null;
        $reliefBundle = $guard->guard_type === 'reliever'
            ? ReliefBundle::query()->with('shiftTime')
                ->where('reliever_guard_id', $guard->id)
                ->first()
            : null;
        if (RosterEngine::isPlanner()) {
            // The Roster Planner, not the old pattern and bundle tables, says where the guard is posted.
            // Planner only: a stale pattern left over from before the switch must not point at the old site.
            $adapter = app(PlannerPostAdapter::class);
            $guardPattern = ($guard->guard_type ?? 'permanent') === 'permanent' ? $adapter->patternFor($guard) : null;
            $reliefBundle = $guard->guard_type === 'reliever' ? $adapter->bundleFor($guard) : null;
        }

        $coverageSiteId = $attendance?->client_site_id
            ?? $scheduledShift?->client_site_id
            ?? $guardPattern?->client_site_id
            ?? $relieverRotation?->client_site_id
            ?? $guard->currentAssignment()?->client_site_id;
        $coverageShift = $this->resolveCoverageShift($dateString, $scheduledShift, $guardPattern, $reliefBundle);
        $coverageShift['client_site_id'] = $coverageSiteId;
        $standbyShift = null;
        $standbyAttendance = null;
        $standbyAlreadyOnDuty = false;
        if ($attendance && (
            $attendance->check_in_time
            || (!$attendance->check_out_time && in_array($attendance->status, ['present', 'late'], true))
        )) {
            return back()->withErrors(['guard_id' => 'Guard is already on duty; cannot mark absent.']);
        }

        if ($standby) {
            if (!$coverageSiteId || !$coverageShift['start_time'] || !$coverageShift['end_time']) {
                return back()->withErrors([
                    'standby_guard_id' => "Could not determine the absent guard's site and shift time. Set the guard's posting and shift first.",
                ]);
            }
            if (!ClientSite::query()->whereKey($coverageSiteId)->where('status', 'active')->exists()) {
                return back()->withErrors(['standby_guard_id' => "The absent guard's site is inactive; choose an active posting before assigning cover."]);
            }
            if ($makePermanent && !$coverageShift['schedule_shift_id']) {
                return back()->withErrors([
                    'standby_guard_id' => 'A saved shift-time template is required to make the standby guard a permanent replacement.',
                ]);
            }

            $standbyAttendance = Attendance::query()
                ->where('guard_id', $standby->id)
                ->whereDate('date', $date)
                ->whereNull('check_out_time')
                ->where(function ($query) {
                    $query->whereNotNull('check_in_time')
                        ->orWhereIn('status', ['present', 'late']);
                })
                ->orderByDesc('id')
                ->first();
            $standbyAlreadyOnDuty = $standbyAttendance !== null;
            if ($standbyAlreadyOnDuty && (int) $standbyAttendance->client_site_id !== (int) $coverageSiteId) {
                return back()->withErrors(['standby_guard_id' => 'This standby guard is already on duty at another site.']);
            }

            $standbyShift = GuardShift::query()
                ->where('guard_id', $standby->id)
                ->whereDate('date', $date)
                ->whereNotIn('status', ['cancelled', 'missed'])
                ->orderBy('start_time')
                ->first();
            if ($standbyShift && (
                (int) $standbyShift->client_site_id !== (int) $coverageSiteId
                || $standbyShift->start_time->ne($coverageShift['start_time'])
                || $standbyShift->end_time->ne($coverageShift['end_time'])
            )) {
                return back()->withErrors(['standby_guard_id' => 'This standby guard is already scheduled for another shift today.']);
            }
        }

        $attendance = DB::transaction(function () use (
            $attendance,
            $guard,
            $date,
            $notes,
            $standby,
            $scheduledShift,
            $standbyShift,
            $standbyAttendance,
            $standbyAlreadyOnDuty,
            $coverageSiteId,
            $request,
            $coverageShift,
            $makePermanent,
            $validated,
        ) {
            if ($attendance) {
                $attendance->status = 'absent';
                $attendance->supervisor_id = Auth::id();
                $attendance->check_in_notes = trim(($attendance->check_in_notes ?: '') . ' Marked absent by control room.' . ($notes ? ' ' . $notes : ''));
                $attendance->source = 'control_room_mark_absent';
                $attendance->save();
            } else {
                $attendance = new Attendance([
                    'guard_id' => $guard->id,
                    'supervisor_id' => Auth::id(),
                    'client_site_id' => $coverageSiteId,
                    'date' => $date,
                    'check_in_time' => null,
                    'check_out_time' => null,
                    'hours_worked' => 0,
                    'overtime_hours' => 0,
                    'status' => 'absent',
                    'check_in_notes' => trim('Marked absent by control room.' . ($notes ? ' ' . $notes : '')),
                    'backdated' => false,
                    'backdated_reason' => null,
                    'source' => 'control_room_mark_absent',
                ]);
                $attendance->save();
            }

            if ($scheduledShift?->status === 'scheduled') {
                $scheduledShift->status = 'missed';
                $scheduledShift->save();
            }

            $existingCoverage = GuardCoverageAssignment::query()
                ->with('shift')
                ->where('covered_guard_id', $guard->id)
                ->whereDate('date', $date)
                ->where('coverage_type', 'standby')
                ->first();

            if (!$standby) {
                if ($existingCoverage?->shift
                    && $existingCoverage->shift->source === 'control_room_standby_cover'
                    && $existingCoverage->shift->status === 'scheduled') {
                    $existingCoverage->shift->delete();
                }
                $existingCoverage?->delete();
                return $attendance;
            }

            $coveringShift = $standbyShift;
            if (!$coveringShift) {
                $coveringShift = GuardShift::create([
                    'guard_id' => $standby->id,
                    'client_site_id' => $coverageSiteId,
                    'assigned_by' => Auth::id(),
                    'date' => $date,
                    'start_time' => $coverageShift['start_time'],
                    'end_time' => $coverageShift['end_time'],
                    'shift_type' => $coverageShift['shift_type'],
                    'source' => 'control_room_standby_cover',
                    'instructions' => 'Standby cover for ' . $guard->name,
                    'status' => 'scheduled',
                    'notes' => 'Covering guard #' . $guard->id,
                ]);
            }

            if ($existingCoverage?->shift
                && $existingCoverage->shift->id !== $coveringShift?->id
                && $existingCoverage->shift->source === 'control_room_standby_cover'
                && $existingCoverage->shift->status === 'scheduled') {
                $existingCoverage->shift->delete();
            }

            GuardCoverageAssignment::updateOrCreate(
                [
                    'covered_guard_id' => $guard->id,
                    'date' => $date->toDateString(),
                    'coverage_type' => 'standby',
                ],
                [
                    'covering_guard_id' => $standby->id,
                    'client_site_id' => $attendance->client_site_id,
                    'shift_id' => $coveringShift?->id,
                    'assigned_by' => $request->user()?->id,
                    'status' => 'scheduled',
                ],
            );

            if ($standbyAlreadyOnDuty && $standbyAttendance) {
                app(StandbyCoverageService::class)->recordCheckIn($standbyAttendance);
            }

            if ($makePermanent) {
                $this->promoteStandbyToPermanent(
                    $guard,
                    $standby,
                    $coverageSiteId,
                    (int) $coverageShift['schedule_shift_id'],
                    (int) $validated['default_off_day'],
                    $date,
                    $request,
                );
            }

            return $attendance;
        });

		try {
			event(new \App\Events\AttendanceUpdated($attendance->id, 'Marked absent by control room', [
				'supervisor_id' => Auth::id(),
				'guard_id' => $attendance->guard_id,
				'client_site_id' => $attendance->client_site_id,
				'date' => $attendance->date?->toDateString(),
				'status' => $attendance->status,
				'source' => $attendance->source,
			]));
		} catch (\Throwable $e) {}

		return back()->with('success', 'Guard marked absent.');
	}

    /**
     * Resolve the absent guard's date-specific shift first, then fall back to
     * the standing permanent pattern or the reliever's configured shift time.
     *
     * @return array{start_time: ?Carbon, end_time: ?Carbon, shift_type: ?string, schedule_shift_id: ?int}
     */
    private function resolveCoverageShift(
        string $date,
        ?GuardShift $scheduledShift,
        ?GuardShiftPattern $pattern,
        ?ReliefBundle $reliefBundle,
    ): array {
        $configuredTemplate = $pattern?->scheduleShift ?? $reliefBundle?->shiftTime;
        $template = null;
        if ($scheduledShift) {
            $start = $scheduledShift->start_time->copy();
            $end = $scheduledShift->end_time->copy();
            $shiftType = $scheduledShift->shift_type;
            $configuredShiftType = $pattern?->shift_type ?? $configuredTemplate?->shift_type;
            if (
                $configuredTemplate
                && $configuredShiftType === $shiftType
                && Carbon::parse($configuredTemplate->start_time)->format('H:i:s') === $start->format('H:i:s')
                && Carbon::parse($configuredTemplate->end_time)->format('H:i:s') === $end->format('H:i:s')
            ) {
                $template = $configuredTemplate;
            }
        } elseif ($configuredTemplate) {
            $template = $configuredTemplate;
            $window = StandbyCoverageService::shiftWindow($date, $template->start_time, $template->end_time);
            $start = $window['start'];
            $end = $window['end'];
            $shiftType = $pattern?->shift_type ?? $template->shift_type;
        } else {
            return [
                'start_time' => null,
                'end_time' => null,
                'shift_type' => null,
                'schedule_shift_id' => null,
            ];
        }

        if (!$template && $scheduledShift) {
            $template = ShiftTemplate::query()
                ->where('status', 'active')
                ->where('is_global', true)
                ->where('shift_type', $shiftType)
                ->whereTime('start_time', $start->format('H:i:s'))
                ->whereTime('end_time', $end->format('H:i:s'))
                ->first();
        }

        $usableTemplateId = $template
            && $template->status === 'active'
            && $template->is_global
                ? (int) $template->id
                : null;

        return [
            'start_time' => $start,
            'end_time' => $end,
            'shift_type' => $shiftType,
            'schedule_shift_id' => $usableTemplateId,
        ];
    }

    private function promoteStandbyToPermanent(
        Guard $coveredGuard,
        Guard $standby,
        int $siteId,
        int $scheduleShiftId,
        int $defaultOffDay,
        Carbon $effectiveDate,
        Request $request,
    ): void {
        $date = $effectiveDate->toDateString();
        $site = ClientSite::query()->whereKey($siteId)->where('status', 'active')->first();
        $template = ShiftTemplate::query()
            ->whereKey($scheduleShiftId)
            ->where('status', 'active')
            ->where('is_global', true)
            ->first();

        if (!$site || !$template) {
            throw ValidationException::withMessages([
                'standby_guard_id' => 'The posting or reusable shift time is no longer active. Refresh and try again.',
            ]);
        }

        $standbyAssignments = GuardAssignment::query()
            ->where('guard_id', $standby->id)
            ->where('is_active', true)
            ->whereDate('start_date', '<=', $date)
            ->where(function ($query) use ($date) {
                $query->whereNull('end_date')->orWhereDate('end_date', '>=', $date);
            });

        if ((clone $standbyAssignments)->where('client_site_id', '!=', $siteId)->exists()) {
            throw ValidationException::withMessages([
                'standby_guard_id' => 'This standby guard already has another active posting. Resolve that assignment before promoting them.',
            ]);
        }

        $existingStandbyAssignment = (clone $standbyAssignments)
            ->where('client_site_id', $siteId)
            ->first();

        GuardAssignment::query()
            ->where('guard_id', $coveredGuard->id)
            ->where('is_active', true)
            ->whereDate('start_date', '<=', $date)
            ->where(function ($query) use ($date) {
                $query->whereNull('end_date')->orWhereDate('end_date', '>=', $date);
            })
            ->update([
                'end_date' => $date,
                'is_active' => false,
            ]);

        if ($existingStandbyAssignment) {
            $existingStandbyAssignment->update([
                'assignment_type' => 'permanent',
                'assigned_by' => $request->user()?->id,
            ]);
        } else {
            GuardAssignment::create([
                'guard_id' => $standby->id,
                'client_site_id' => $siteId,
                'assigned_by' => $request->user()?->id,
                'start_date' => $date,
                'end_date' => null,
                'assignment_type' => 'permanent',
                'notes' => 'Promoted to replace guard #' . $coveredGuard->id,
                'is_active' => true,
            ]);
        }

        GuardShiftPattern::query()
            ->where('guard_id', $coveredGuard->id)
            ->where('is_active', true)
            ->update(['is_active' => false]);
        GuardShift::query()
            ->where('guard_id', $coveredGuard->id)
            ->whereDate('date', '>', $date)
            ->where('status', 'scheduled')
            ->update(['status' => 'cancelled']);

        GuardShiftPattern::query()
            ->where('guard_id', $standby->id)
            ->where('is_active', true)
            ->update(['is_active' => false]);
        GuardShiftPattern::create([
            'guard_id' => $standby->id,
            'schedule_shift_id' => $template->id,
            'client_site_id' => $siteId,
            'shift_type' => $template->shift_type,
            'effective_from' => $date,
            'effective_to' => null,
            'is_active' => true,
            'created_by' => $request->user()?->id,
            'notes' => 'Permanent replacement for guard #' . $coveredGuard->id,
        ]);

        $standby->guard_type = 'permanent';
        $standby->default_off_day = $defaultOffDay;
        $standby->save();

        // With the Roster Planner in charge, the replaced guard's post ends and the promoted standby
        // is put on it. The pattern written above is inert once the old generator is switched off,
        // so without this the new permanent guard would never appear on the roster.
        if (RosterEngine::isPlanner()) {
            $schedules = app(GuardScheduleService::class);
            $schedules->siteUnassigned($coveredGuard);
            $schedules->set($standby, $siteId, (int) $template->id, GuardPostSync::isoOffDay($defaultOffDay), $request->user()?->id);
        }
    }

    /**
     * Check out a guard who is currently on duty.
     */
    public function checkOut(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'guard_id' => ['required', 'integer', 'exists:guards,id'],
            'notes' => ['nullable', 'string', 'max:500'],
            'time' => ['nullable', 'date_format:H:i'],
            'reason_code' => ['nullable', 'string', 'max:100'],
        ]);

        $guard = Guard::findOrFail($validated['guard_id']);
        if (!in_array($guard->status, Guard::ACTIVE_STATUSES, true)) {
            return back()->withErrors(['guard_id' => 'Cannot check out an inactive guard.']);
        }

        // Find today's attendance record with check-in but no check-out
        $attendance = Attendance::where('guard_id', $validated['guard_id'])
            ->whereDate('date', Carbon::today())
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->first();

        if (!$attendance) {
            return back()->withErrors(['guard_id' => 'No active check-in found for this guard today.']);
        }

        // Determine check-out time
        $checkOutTime = $validated['time']
            ? Carbon::parse(Carbon::today()->format('Y-m-d') . ' ' . $validated['time'])
            : now();

        // Update attendance record
        $attendance->check_out_time = $checkOutTime;
        $attendance->check_out_notes = trim(($validated['notes'] ?? '') . ($validated['reason_code'] ? ' [Reason: ' . $validated['reason_code'] . ']' : ''));
        $attendance->source = $attendance->source ?: 'control_room_manual_checkout';

        // Calculate hours
        if (method_exists($attendance, 'calculateHours')) {
            $attendance->calculateHours();
        }

        $attendance->save();

        // Dispatch event for real-time updates
        try {
            event(new \App\Events\AttendanceUpdated($attendance->id, 'Checked out by control room', [
                'supervisor_id' => Auth::id(),
                'guard_id' => $attendance->guard_id,
                'client_site_id' => $attendance->client_site_id,
                'date' => $attendance->date?->toDateString(),
                'status' => $attendance->status,
                'source' => $attendance->source,
                'check_out_time' => $checkOutTime->toIsoString(),
            ]));
        } catch (\Throwable $e) {}

        return back()->with('success', 'Guard checked out successfully.');
    }

    /**
     * Display previous week's attendance records for Control Room editing.
     * Only shows records from the previous week (Mon-Sun).
     */
    public function index(Request $request): InertiaResponse
    {
        $today = Carbon::today();
        $isTuesday = $today->isTuesday();

        // Calculate previous week range (Monday-Sunday)
        $lastWeekStart = $today->copy()->subWeek()->startOfWeek();
        $lastWeekEnd = $today->copy()->subWeek()->endOfWeek();

        $perPage = (int) $request->input('per_page', 20);
        $perPage = max(5, min($perPage, 100));

        $attendance = Attendance::with(['guardRelation', 'clientSite.client', 'supervisor'])
            ->whereBetween('date', [$lastWeekStart->toDateString(), $lastWeekEnd->toDateString()])
            ->when($request->input('search'), function ($q, $search) {
                $q->whereHas('guardRelation', function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('status'), function ($q, $status) {
                $q->where('status', $status);
            })
            ->when($request->input('site_id'), function ($q, $siteId) {
                $q->where('client_site_id', (int) $siteId);
            })
            ->when($request->input('date'), function ($q, $date) {
                $q->whereDate('date', $date);
            })
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        $sites = ClientSite::with('client')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'client_id']);

        $user = Auth::user();
        $isSuperAdmin = $user && $user->hasRole('super_admin');

        return Inertia::render('Attendance/Index', [
            'mode' => 'control-room',
            'attendance' => $attendance,
            'filters' => $request->only(['search', 'status', 'site_id', 'date', 'per_page']),
            'sites' => $sites,
            'isTuesday' => $isTuesday,
            'isSuperAdmin' => $isSuperAdmin,
            'lastWeekRange' => [
                'start' => $lastWeekStart->toDateString(),
                'end' => $lastWeekEnd->toDateString(),
                'display' => $lastWeekStart->format('M d') . ' - ' . $lastWeekEnd->format('M d, Y'),
            ],
            'canEdit' => $isSuperAdmin || $isTuesday,
        ]);
    }

    /**
     * Show edit form for an attendance record.
     * Control Room can only edit on Tuesdays and only previous week's records.
     */
    public function edit(Attendance $attendance): InertiaResponse|RedirectResponse
    {
        $user = Auth::user();
        $isSuperAdmin = $user && $user->hasRole('super_admin');

        if (!$isSuperAdmin) {
            $today = Carbon::today();

            // Must be Tuesday
            if (!$today->isTuesday()) {
                return redirect()->route('control-room.attendance.index')
                    ->withErrors(['edit_window' => 'Attendance records can only be edited on Tuesdays.']);
            }

            // Must be from previous week
            $recordDate = Carbon::parse($attendance->date);
            $lastWeekStart = $today->copy()->subWeek()->startOfWeek();
            $lastWeekEnd = $today->copy()->subWeek()->endOfWeek();

            if ($recordDate->lt($lastWeekStart) || $recordDate->gt($lastWeekEnd)) {
                return redirect()->route('control-room.attendance.index')
                    ->withErrors(['edit_window' => 'Control Room can only edit attendance records from the previous week.']);
            }
        }

        $attendance->load(['guardRelation', 'clientSite.client']);
        if (!$attendance->guardRelation || !in_array($attendance->guardRelation->status, Guard::ACTIVE_STATUSES, true)) {
            return redirect()->route('control-room.attendance.index')
                ->withErrors(['guard_id' => 'Attendance for inactive guards is read-only.']);
        }

        $sites = ClientSite::with('client')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'client_id']);

        $guards = Guard::whereIn('status', Guard::ACTIVE_STATUSES)
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id']);

        return Inertia::render('ControlRoom/Attendance/Edit', [
            'attendance' => $attendance,
            'sites' => $sites,
            'guards' => $guards,
            'isSuperAdmin' => $isSuperAdmin,
        ]);
    }

    /**
     * Update an attendance record.
     * Control Room can only update on Tuesdays and only previous week's records.
     */
    public function update(Request $request, Attendance $attendance): RedirectResponse
    {
        $user = Auth::user();
        $isSuperAdmin = $user && $user->hasRole('super_admin');

        $attendance->loadMissing('guardRelation');
        if (!$attendance->guardRelation || !in_array($attendance->guardRelation->status, Guard::ACTIVE_STATUSES, true)) {
            return back()->withErrors(['guard_id' => 'Attendance for inactive guards is read-only.']);
        }

        if (!$isSuperAdmin) {
            $today = Carbon::today();

            // Must be Tuesday
            if (!$today->isTuesday()) {
                return redirect()->route('control-room.attendance.index')
                    ->withErrors(['edit_window' => 'Attendance records can only be edited on Tuesdays.']);
            }

            // Must be from previous week
            $recordDate = Carbon::parse($attendance->date);
            $lastWeekStart = $today->copy()->subWeek()->startOfWeek();
            $lastWeekEnd = $today->copy()->subWeek()->endOfWeek();

            if ($recordDate->lt($lastWeekStart) || $recordDate->gt($lastWeekEnd)) {
                return redirect()->route('control-room.attendance.index')
                    ->withErrors(['edit_window' => 'Control Room can only edit attendance records from the previous week.']);
            }
        }

        $validated = $request->validate([
            'guard_id' => 'required|exists:guards,id',
            'client_site_id' => 'required|exists:client_sites,id',
            'date' => 'required|date',
            'check_in_time' => 'nullable|date_format:H:i',
            'check_out_time' => 'nullable|date_format:H:i|after_or_equal:check_in_time',
            'status' => 'required|in:present,absent,late,half_day,leave',
            'check_in_notes' => 'nullable|string|max:500',
            'check_out_notes' => 'nullable|string|max:500',
            'edit_reason' => $isSuperAdmin ? 'nullable|string|max:500' : 'required|string|max:500',
        ]);

        $targetGuard = Guard::find($validated['guard_id']);
        if (!$targetGuard || !in_array($targetGuard->status, Guard::ACTIVE_STATUSES, true)) {
            return back()->withErrors(['guard_id' => 'Cannot assign attendance to an inactive guard.']);
        }

        // Build edit notes with reason
        $editNote = '';
        if (!$isSuperAdmin) {
            $editNote = '[Control Room Edit - Tuesday Window] ' . ($validated['edit_reason'] ?? '');
        } else {
            $editNote = '[Super Admin Edit] ' . ($validated['edit_reason'] ?? '');
        }

        // Combine date and times
        $checkInDateTime = $validated['check_in_time']
            ? Carbon::parse($validated['date'] . ' ' . $validated['check_in_time'])
            : null;
        $checkOutDateTime = $validated['check_out_time']
            ? Carbon::parse($validated['date'] . ' ' . $validated['check_out_time'])
            : null;

        // Append edit note to existing notes
        $checkInNotes = $validated['check_in_notes'] ?? $attendance->check_in_notes ?? '';
        if ($editNote) {
            $checkInNotes = trim($checkInNotes . ' ' . $editNote);
        }

        $attendance->update([
            'guard_id' => $validated['guard_id'],
            'client_site_id' => $validated['client_site_id'],
            'date' => $validated['date'],
            'check_in_time' => $checkInDateTime,
            'check_out_time' => $checkOutDateTime,
            'status' => $validated['status'],
            'check_in_notes' => $checkInNotes,
            'check_out_notes' => $validated['check_out_notes'] ?? $attendance->check_out_notes,
            'source' => $attendance->source ?? 'manual_edit',
        ]);

        // Calculate hours if both times are present
        if ($checkInDateTime && $checkOutDateTime) {
            $attendance->calculateHours();
        }

        // Dispatch event for real-time notifications
        $guard = Guard::find($validated['guard_id']);
        $site = ClientSite::find($validated['client_site_id']);

        try {
            event(new \App\Events\AttendanceUpdated(
                $attendance->id,
                "Attendance record updated by " . ($isSuperAdmin ? 'Super Admin' : 'Control Room'),
                [
                    'id' => $attendance->id,
                    'guard_name' => $guard?->name ?? 'Unknown',
                    'site_name' => $site?->name ?? 'Unknown',
                    'client_name' => $site?->client?->name ?? 'Unknown',
                    'action' => 'manual_edit',
                    'timestamp' => now()->toISOString(),
                    'status' => $validated['status'],
                    'supervisor_id' => Auth::id(),
                    'edited_by_role' => $isSuperAdmin ? 'super_admin' : 'control_room',
                ]
            ));
        } catch (\Throwable $e) {}

        return redirect()->route('control-room.attendance.index')
            ->with('success', 'Attendance record updated successfully.');
    }
}
