<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Guards\Attendance;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardCoverageAssignment;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Shift as GuardShift;
use App\Models\User;
use Carbon\Carbon;
use App\Services\RotaResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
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
        if (in_array($guard->status, ['dismissed', 'absconded'], true)) {
            return back()->withErrors(['guard_id' => 'Cannot mark attendance for dismissed or absconded guards.']);
        }

        $date = Carbon::today();
        if (
            ($guard->guard_type ?? 'permanent') === 'permanent'
            && app(RotaResolver::class)->getDayStatus((int) $guard->id, $date->toDateString())['is_off']
        ) {
            return back()->withErrors(['guard_id' => 'This guard is scheduled off today; arrange reliever coverage instead.']);
        }

        $notes = $validated['notes'] ?? null;

        $attendance = Attendance::where('guard_id', $validated['guard_id'])
            ->whereDate('date', $date)
            ->orderByDesc('id')
            ->first();

        $siteId = $validated['client_site_id'] ?? null;

        if ($attendance) {
            // If the guard was actually checked in via supervisor/biometrics flow, do not override.
            if ($attendance->check_in_time) {
                return back()->with('success', 'Guard already checked in.');
            }

            if ($attendance->status === 'present') {
                return back()->with('success', 'Guard already marked present.');
            }

            $attendance->status = 'present';
            $attendance->supervisor_id = Auth::id();
            if (!$attendance->client_site_id && $siteId) {
                $attendance->client_site_id = $siteId;
            }
            $attendance->check_in_notes = trim(($attendance->check_in_notes ?: '') . ' Marked present by control room.' . ($notes ? ' ' . $notes : ''));
            $attendance->source = 'control_room_mark_present';
            $attendance->save();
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
            $attendance->save();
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

                // Filter out dismissed/absconded guards
                $validGuardIds = Guard::whereIn('id', $guardIds)
                    ->whereNotIn('status', ['dismissed', 'absconded'])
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
			'notes' => ['nullable','string','max:500'],
		]);

		$guard = Guard::findOrFail($validated['guard_id']);
		if (in_array($guard->status, ['dismissed', 'absconded'], true)) {
			return back()->withErrors(['guard_id' => 'Cannot mark attendance for dismissed or absconded guards.']);
		}

		$date = Carbon::today();
        if (
            ($guard->guard_type ?? 'permanent') === 'permanent'
            && app(RotaResolver::class)->getDayStatus((int) $guard->id, $date->toDateString())['is_off']
        ) {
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

        $coverageSiteId = $attendance?->client_site_id
            ?? $scheduledShift?->client_site_id
            ?? $guard->currentAssignment()?->client_site_id;
        $standbyShift = null;
        if ($attendance && (
            $attendance->check_in_time
            || (!$attendance->check_out_time && in_array($attendance->status, ['present', 'late'], true))
        )) {
            return back()->withErrors(['guard_id' => 'Guard is already on duty; cannot mark absent.']);
        }

        if ($standby) {
            $siteId = $coverageSiteId;
            if (!$siteId) {
                return back()->withErrors(['standby_guard_id' => 'The absent guard has no posting to assign coverage to.']);
            }

            $alreadyOnDuty = Attendance::query()
                ->where('guard_id', $standby->id)
                ->whereDate('date', $date)
                ->whereNull('check_out_time')
                ->where(function ($query) {
                    $query->whereNotNull('check_in_time')
                        ->orWhereIn('status', ['present', 'late']);
                })
                ->exists();
            if ($alreadyOnDuty) {
                return back()->withErrors(['standby_guard_id' => 'This standby guard is already on duty.']);
            }

            $standbyShift = GuardShift::query()
                ->where('guard_id', $standby->id)
                ->whereDate('date', $date)
                ->whereNotIn('status', ['cancelled', 'missed'])
                ->orderBy('start_time')
                ->first();
            if ($standbyShift && (!$scheduledShift
                || (int) $standbyShift->client_site_id !== (int) $siteId
                || $standbyShift->start_time->ne($scheduledShift->start_time)
                || $standbyShift->end_time->ne($scheduledShift->end_time))) {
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
            $coverageSiteId,
            $request,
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
            if (!$coveringShift && $scheduledShift) {
                $coveringShift = GuardShift::create([
                    'guard_id' => $standby->id,
                    'client_site_id' => $scheduledShift->client_site_id,
                    'assigned_by' => Auth::id(),
                    'date' => $scheduledShift->date,
                    'start_time' => $scheduledShift->start_time,
                    'end_time' => $scheduledShift->end_time,
                    'shift_type' => $scheduledShift->shift_type,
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

        $sites = ClientSite::with('client')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'client_id']);

        $guards = Guard::where('status', 'active')
            ->whereNotIn('status', ['dismissed', 'absconded'])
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
