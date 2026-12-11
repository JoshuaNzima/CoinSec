<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Http\JsonResponse;
use App\Models\Holiday;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardOffDay;
use App\Models\User;
use App\Models\Guards\Shift as GuardShift;
use App\Models\GuardRotaException;
use App\Models\RotaTemplateDay;
use App\Support\HRSettings;
use Carbon\Carbon;
use Carbon\CarbonPeriod;

class LeaveController extends Controller
{
     public function index(Request $request): \Inertia\Response {
        $today = Carbon::today();
        $monthStart = $request->query('month_start');
        $monthEnd = $request->query('month_end');

        $start = $monthStart ? Carbon::parse($monthStart) : $today->copy()->startOfMonth();
        $end = $monthEnd ? Carbon::parse($monthEnd) : $today->copy()->endOfMonth();

        $guards = Guard::active()
            ->orderBy('name')
            ->get(['id','name','employee_id'])
            ->map(fn($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'employee_id' => $g->employee_id,
                'type' => 'guard',
                'type_label' => 'Guard',
                'model' => Guard::class,
            ]);
        $officers = User::query()
            ->where('status', 'active')
            ->whereDoesntHave('roles', fn ($query) => $query->whereIn('name', ['admin', 'super_admin', 'client']))
            ->whereHas('roles', fn ($query) => $query->whereNotIn('name', ['admin', 'super_admin', 'client']))
            ->where(function ($query): void {
                $query->whereNull('employee_id')
                    ->orWhereNotIn('employee_id', Guard::withTrashed()
                        ->whereNotNull('employee_id')
                        ->select('employee_id'));
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'employee_id'])
            ->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'employee_id' => $user->employee_id ?? $user->email,
                'type' => 'user',
                'type_label' => 'Officer',
                'model' => User::class,
            ]);

        // Light bootstrap data: upcoming holidays in month
        $holidays = Holiday::query()
            ->whereBetween('date', [$start->copy()->startOfMonth(), $end->copy()->endOfMonth()])
            ->orderBy('date')
            ->get(['id','name','date','is_recurring','type']);

        $hrSettings = HRSettings::all();

        return Inertia::render('HR/Roster', [
            'employees' => $guards->concat($officers)->values(),
            'guards' => $guards,
            'initial_month' => $today->format('Y-m-01'),
            'initial_holidays' => $holidays,
            'roster_week_start' => $hrSettings['roster_week_start'],
            'require_leave_reason' => $hrSettings['require_leave_reason'],
            'can_manage_leaves' => $request->user()->can('hr.employees.manage'),
        ]);
    }

    public function events(Request $request): JsonResponse
    {
        $request->validate([
            'start' => ['required','date'],
            'end' => ['required','date','after_or_equal:start'],
        ]);

        $start = Carbon::parse($request->query('start'))->startOfDay();
        $end = Carbon::parse($request->query('end'))->endOfDay();

        // Holidays: include both fixed (within range) and recurring (match month-day)
        $fixedHolidays = Holiday::where('is_recurring', false)
            ->whereBetween('date', [$start->copy()->toDateString(), $end->copy()->toDateString()])
            ->get();

        $recurringHolidays = Holiday::where('is_recurring', true)->get();

        $events = [];

        foreach ($fixedHolidays as $h) {
            $events[] = [
                'entity' => 'holiday',
                'entity_id' => $h->id,
                'date' => Carbon::parse($h->date)->toDateString(),
                'title' => $h->name,
                'type' => 'holiday',
                'color' => 'red',
                'meta' => ['is_recurring' => false, 'holiday_type' => $h->type],
            ];
        }

        if ($recurringHolidays->isNotEmpty()) {
            $period = CarbonPeriod::create($start->copy()->toDateString(), $end->copy()->toDateString());
            foreach ($period as $day) {
                foreach ($recurringHolidays as $h) {
                    $hDate = Carbon::parse($h->date);
                    if ($day->month === $hDate->month && $day->day === $hDate->day) {
                        $events[] = [
                            'entity' => 'holiday',
                            'entity_id' => $h->id,
                            'date' => $day->toDateString(),
                            'title' => $h->name,
                            'type' => 'holiday',
                            'color' => 'red',
                            'meta' => ['is_recurring' => true, 'holiday_type' => $h->type],
                        ];
                    }
                }
            }
        }

        $guards = Guard::active()
            ->get(['id', 'name', 'employee_id', 'rota_template_id', 'default_off_day']);
        $guardIds = $guards->pluck('id');
        $templateIds = $guards->pluck('rota_template_id')->filter()->unique()->values();

        $templateOffDays = RotaTemplateDay::query()
            ->whereIn('rota_template_id', $templateIds)
            ->where('is_off', true)
            ->get(['rota_template_id', 'weekday'])
            ->groupBy('rota_template_id');

        $exceptions = GuardRotaException::query()
            ->whereIn('guard_id', $guardIds)
            ->whereDate('start_date', '<=', $end->toDateString())
            ->where(function ($q) use ($start) {
                $q->whereNull('end_date')->orWhereDate('end_date', '>=', $start->toDateString());
            })
            ->orderByDesc('id')
            ->get()
            ->groupBy('guard_id');

        // Guard off-days overlapping the range
        $offDays = GuardOffDay::with('guardRelation:id,name,employee_id')
            ->whereDate('start_date', '<=', $end->toDateString())
            ->where(function($q) use ($start) {
                $q->whereNull('end_date')->orWhereDate('end_date', '>=', $start->toDateString());
            })
            ->get();

        $legacyOffDayKeys = [];
        foreach ($offDays as $off) {
            $offStart = Carbon::parse($off->start_date)->startOfDay();
            $offEnd = $off->end_date ? Carbon::parse($off->end_date)->endOfDay() : $offStart->copy()->endOfDay();

            $rangeStart = $offStart->greaterThan($start) ? $offStart : $start->copy();
            $rangeEnd = $offEnd->lessThan($end) ? $offEnd : $end->copy();

            $period = CarbonPeriod::create($rangeStart->toDateString(), $rangeEnd->toDateString());
            foreach ($period as $day) {
                $date = $day->toDateString();
                $guardId = (int) $off->guard_id;
                $hasException = $exceptions->get($guardId, collect())->contains(
                    fn ($exception) => $exception->start_date?->toDateString() <= $date
                        && (!$exception->end_date || $exception->end_date->toDateString() >= $date)
                );
                if ($hasException) {
                    continue;
                }

                $legacyOffDayKeys[$guardId][$date] = true;
                $events[] = [
                    'entity' => 'off_day',
                    'entity_id' => $off->id,
                    'date' => $date,
                    'title' => 'Off: '.($off->guardRelation?->name ?? 'Guard'),
                    'type' => 'off_day',
                    'color' => 'indigo',
                    'meta' => [
                        'guard_id' => $off->guard_id,
                        'guard' => $off->guardRelation ? [
                            'id' => $off->guardRelation->id,
                            'name' => $off->guardRelation->name,
                            'employee_id' => $off->guardRelation->employee_id,
                        ] : null,
                        'reason' => $off->reason,
                        'start_date' => $off->start_date ? Carbon::parse($off->start_date)->toDateString() : null,
                        'end_date' => $off->end_date ? Carbon::parse($off->end_date)->toDateString() : null,
                    ],
                ];
            }
        }

        $calendarDays = iterator_to_array(CarbonPeriod::create($start->toDateString(), $end->toDateString()));
        foreach ($guards as $guard) {
            $guardExceptions = $exceptions->get($guard->id, collect());
            foreach ($calendarDays as $day) {
                $date = $day->toDateString();
                $weekday = (int) ($day->dayOfWeekIso % 7);
                $exception = $guardExceptions->first(
                    fn ($candidate) => $candidate->start_date?->toDateString() <= $date
                        && (!$candidate->end_date || $candidate->end_date->toDateString() >= $date)
                );

                $reason = null;
                if ($exception) {
                    $intent = $exception->intent ?? 'off';
                    if (in_array($intent, ['off', 'swap'], true)) {
                        $reason = "intent:{$intent}";
                    }
                } elseif (isset($legacyOffDayKeys[$guard->id][$date])) {
                    continue;
                } elseif ($guard->rota_template_id) {
                    $isOff = $templateOffDays
                        ->get($guard->rota_template_id, collect())
                        ->contains(fn ($templateDay) => (int) $templateDay->weekday === $weekday);
                    if ($isOff) {
                        $reason = 'template_off';
                    }
                } elseif (!isset($legacyOffDayKeys[$guard->id][$date])
                    && $guard->default_off_day !== null
                    && (int) $guard->default_off_day === $weekday) {
                    $reason = 'default_off_day';
                }

                if ($reason === null) {
                    continue;
                }

                $events[] = [
                    'entity' => 'scheduled_off_day',
                    'entity_id' => $exception?->id ?? $guard->id,
                    'date' => $date,
                    'title' => 'Off: '.$guard->name,
                    'type' => 'scheduled_off_day',
                    'color' => 'indigo',
                    'meta' => [
                        'guard_id' => $guard->id,
                        'guard' => [
                            'id' => $guard->id,
                            'name' => $guard->name,
                            'employee_id' => $guard->employee_id,
                        ],
                        'reason' => $reason,
                        'start_date' => $exception?->start_date?->toDateString(),
                        'end_date' => $exception?->end_date?->toDateString(),
                    ],
                ];
            }
        }

        $shifts = GuardShift::query()
            ->with(['guardRelation:id,name,employee_id', 'clientSite:id,name'])
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->whereNotIn('status', ['cancelled'])
            ->orderBy('date')
            ->orderBy('start_time')
            ->get();

        foreach ($shifts as $shift) {
            if (!$shift->date) {
                continue;
            }

            $guardName = $shift->guardRelation?->name ?? 'Guard';
            $siteName = $shift->clientSite?->name;
            $startTime = $shift->start_time?->format('H:i');
            $endTime = $shift->end_time?->format('H:i');
            $events[] = [
                'entity' => 'shift',
                'entity_id' => $shift->id,
                'date' => Carbon::parse($shift->date)->toDateString(),
                'title' => $siteName ? "{$guardName} - {$siteName}" : $guardName,
                'type' => 'shift',
                'color' => 'blue',
                'meta' => [
                    'guard_id' => $shift->guard_id,
                    'guard' => $shift->guardRelation ? [
                        'id' => $shift->guardRelation->id,
                        'name' => $shift->guardRelation->name,
                        'employee_id' => $shift->guardRelation->employee_id,
                    ] : null,
                    'site' => $siteName,
                    'start_time' => $startTime,
                    'end_time' => $endTime,
                    'shift_type' => $shift->shift_type,
                    'status' => $shift->status,
                ],
            ];
        }

        return response()->json(['success' => true, 'events' => $events]);
    }

    public function storeHoliday(Request $request): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'name' => ['required','string','max:100'],
            'date' => ['required','date'],
            'is_recurring' => ['nullable','boolean'],
            'type' => ['nullable','in:company,public'],
        ]);

        $holiday = Holiday::create([
            'name' => $validated['name'],
            'date' => Carbon::parse($validated['date'])->toDateString(),
            'is_recurring' => (bool)($validated['is_recurring'] ?? false),
            'type' => $validated['type'] ?? 'company',
        ]);

        return back()->with('success', 'Holiday created');
    }

    public function updateHoliday(Request $request, Holiday $holiday): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'name' => ['required','string','max:100'],
            'date' => ['required','date'],
            'is_recurring' => ['nullable','boolean'],
            'type' => ['nullable','in:company,public'],
        ]);

        $holiday->update([
            'name' => $validated['name'],
            'date' => Carbon::parse($validated['date'])->toDateString(),
            'is_recurring' => (bool)($validated['is_recurring'] ?? false),
            'type' => $validated['type'] ?? 'company',
        ]);

        return back()->with('success', 'Holiday updated');
    }

    public function destroyHoliday(Holiday $holiday): \Illuminate\Http\RedirectResponse {
        $holiday->delete();
        return back()->with('success', 'Holiday deleted');
    }

    public function storeOffDay(Request $request): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'guard_id' => ['required','integer','exists:guards,id'],
            'start_date' => ['required','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
            'reason' => ['nullable','string','max:255'],
        ]);

        GuardOffDay::create([
            'guard_id' => $validated['guard_id'],
            'start_date' => Carbon::parse($validated['start_date'])->toDateString(),
            'end_date' => !empty($validated['end_date']) ? Carbon::parse($validated['end_date'])->toDateString() : null,
            'reason' => $validated['reason'] ?? null,
        ]);

        return back()->with('success', 'Off day recorded');
    }

    public function updateOffDay(Request $request, GuardOffDay $offDay): \Illuminate\Http\RedirectResponse {
        $validated = $request->validate([
            'guard_id' => ['required','integer','exists:guards,id'],
            'start_date' => ['required','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
            'reason' => ['nullable','string','max:255'],
        ]);

        $offDay->update([
            'guard_id' => $validated['guard_id'],
            'start_date' => Carbon::parse($validated['start_date'])->toDateString(),
            'end_date' => !empty($validated['end_date']) ? Carbon::parse($validated['end_date'])->toDateString() : null,
            'reason' => $validated['reason'] ?? null,
        ]);

        return back()->with('success', 'Off day updated');
    }

    public function destroyOffDay(GuardOffDay $offDay): \Illuminate\Http\RedirectResponse {
        $offDay->delete();
        return back()->with('success', 'Off day deleted');
    }
}
