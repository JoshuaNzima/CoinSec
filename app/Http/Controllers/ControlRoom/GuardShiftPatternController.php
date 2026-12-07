<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardShiftPattern;
use App\Models\ReliefBundle;
use App\Models\Shift as ShiftTemplate;
use App\Models\Zone;
use App\Services\RotaResolver;
use App\Services\Roster\GuardShiftScheduler;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * The standing shift patterns that let the roster build itself.
 *
 * This is the surface the weekly chore moved to. Instead of retyping a week's
 * shifts into `RosterController::generateShifts`, an operator sets each guard's
 * pattern once - which shift template, which site, from when - and the roster
 * materialises from it (see `GuardShiftScheduler`). The page therefore shows two
 * things: the patterns, and the availability they are read against.
 *
 * Availability is resolved by `RotaResolver` for a guard on a date (rota
 * template weekday, legacy off-day row, the guard's own `default_off_day`, or
 * a dated exception). The pattern form can explicitly replace a rota template
 * with a recurring weekly off day; the resolver remains the source of truth
 * used by previews, the roster and materialisation.
 */
class GuardShiftPatternController extends Controller
{
    /** The longest window the availability preview will compute. */
    private const MAX_PREVIEW_DAYS = 62;

    public function index(Request $request)
    {
        $zoneId = (int) $request->query('zone_id');
        $search = trim((string) $request->query('search', ''));

        $patterns = GuardShiftPattern::query()
            ->with([
                'guardRelation:id,name,employee_id,guard_type,zone_id,default_off_day,rota_template_id',
                'scheduleShift:id,name,start_time,end_time',
                'clientSite:id,name',
            ])
            ->whereHas('guardRelation', fn ($guard) => $guard
                ->where('guard_type', 'permanent')
                ->where('status', 'active'))
            ->when($zoneId, fn ($query) => $query->whereHas('guardRelation', fn ($guard) => $guard->where('zone_id', $zoneId)))
            ->when($search !== '', fn ($query) => $query->whereHas('guardRelation', fn ($guard) => $guard->where('name', 'like', "%{$search}%")))
            ->where('is_active', true)
            ->orderByDesc('effective_from')
            ->get();

        return Inertia::render('ControlRoom/Shifts/Patterns', [
            'patterns' => $patterns->map(fn (GuardShiftPattern $pattern) => $this->patternPayload($pattern))->values(),
            'guards' => $this->guardOptions($zoneId),
            'assignedGuardIds' => GuardShiftPattern::query()
                ->where('is_active', true)
                ->whereHas('guardRelation', fn ($guard) => $guard
                    ->where('guard_type', 'permanent')
                    ->where('status', 'active'))
                ->pluck('guard_id')
                ->map(fn ($id) => (int) $id)
                ->values(),
            'relievers' => $this->guardOptionsByType(0, 'reliever'),
            'standbyGuards' => $this->guardOptionsByType(0, 'standby'),
            'rosterEngine' => \App\Services\Roster\RosterEngine::current(),
            'reliefBundles' => ReliefBundle::query()
                ->with(['reliever:id,name,employee_id', 'sites.site:id,name', 'shiftTime:id,name,shift_type,start_time,end_time'])
                ->whereHas('reliever', fn ($guard) => $guard
                    ->where('guard_type', 'reliever')
                    ->where('status', 'active'))
                ->orderBy('name')
                ->get()
                ->map(fn (ReliefBundle $bundle) => [
                    'id' => (int) $bundle->id,
                    'name' => (string) $bundle->name,
                    'reliever_guard_id' => (int) $bundle->reliever_guard_id,
                    'reliever_name' => $bundle->reliever?->name,
                    'shift_time' => $bundle->shiftTime ? [
                        'id' => (int) $bundle->shiftTime->id,
                        'name' => (string) $bundle->shiftTime->name,
                        'shift_type' => (string) ($bundle->shiftTime->shift_type ?? 'custom'),
                        'start_time' => $this->clock($bundle->shiftTime->start_time),
                        'end_time' => $this->clock($bundle->shiftTime->end_time),
                    ] : null,
                    'sites' => $bundle->sites
                        ->map(fn ($bundleSite) => [
                            'id' => (int) $bundleSite->site?->id,
                            'name' => (string) $bundleSite->site?->name,
                        ])
                        ->values(),
                ])
                ->values(),
            'shiftTemplates' => ShiftTemplate::query()
                ->where('is_global', true)
                ->where('status', 'active')
                ->orderBy('name')
                ->get(['id', 'name', 'shift_type', 'start_time', 'end_time'])
                ->map(fn (ShiftTemplate $template) => [
                    'id' => (int) $template->id,
                    'name' => (string) $template->name,
                    'shift_type' => (string) ($template->shift_type ?? 'day'),
                    'start_time' => $this->clock($template->start_time),
                    'end_time' => $this->clock($template->end_time),
                ])
                ->values(),
            'sites' => ClientSite::query()->where('status', 'active')->orderBy('name')->get(['id', 'name'])
                ->map(fn (ClientSite $site) => ['id' => (int) $site->id, 'name' => (string) $site->name])->values(),
            'zones' => Zone::query()->orderBy('name')->get(['id', 'name'])
                ->map(fn (Zone $zone) => ['id' => (int) $zone->id, 'name' => (string) $zone->name])->values(),
            'weekdays' => GuardShiftPattern::WEEKDAYS,
            'shiftTypes' => GuardShiftPattern::SHIFT_TYPES,
            'canManageSetup' => $request->user()?->hasAnyRole([
                'control_room_operator',
                'operations_officer',
                'super_admin',
            ]) ?? false,
            'filters' => [
                'zone_id' => $zoneId ?: null,
                'search' => $search !== '' ? $search : null,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        DB::transaction(function () use ($data, $request): void {
            GuardShiftPattern::create([
                ...$data,
                'created_by' => $request->user()?->id,
            ]);

            $this->applyWeeklyOffDay($data);
        });

        return back()->with('success', 'Shift pattern saved.');
    }

    public function update(Request $request, GuardShiftPattern $pattern)
    {
        $data = $this->validated($request, $pattern);

        DB::transaction(function () use ($pattern, $data): void {
            $pattern->update($data);
            $this->applyWeeklyOffDay($data);
        });

        return back()->with('success', 'Shift pattern updated.');
    }

    public function destroy(GuardShiftPattern $pattern)
    {
        $pattern->delete();

        return back()->with('success', 'Shift pattern removed.');
    }

    /**
     * Why each guard is working or off, day by day, for a window.
     *
     * Reads the same resolver the scheduler reads, so what the page shows and
     * what the roster does cannot disagree.
     */
    public function availability(Request $request, RotaResolver $resolver)
    {
        $data = $request->validate([
            'guard_ids' => ['required', 'array', 'min:1'],
            'guard_ids.*' => ['integer', 'exists:guards,id'],
            'start' => ['required', 'date'],
            'end' => ['required', 'date'],
        ]);

        [$start, $end] = $this->previewWindow($data['start'], $data['end']);
        $days = $this->dateRange($start, $end);

        $statuses = [];
        foreach ($data['guard_ids'] as $guardId) {
            $statuses[(int) $guardId] = array_map(
                fn (string $date) => [
                    'date' => $date,
                    ...$resolver->getDayStatus((int) $guardId, $date),
                ],
                $days,
            );
        }

        return response()->json([
            'success' => true,
            'start' => $start,
            'end' => $end,
            'days' => $days,
            'statuses' => $statuses,
        ]);
    }

    /**
     * Run the scheduler for a window.
     *
     * A dry run counts what a real run would do without writing anything, which
     * is what the page shows before an operator commits to a horizon.
     */
    public function materialise(Request $request, GuardShiftScheduler $scheduler)
    {
        $data = $request->validate([
            'from' => ['required', 'date'],
            'to' => ['required', 'date'],
            'zone_id' => ['nullable', 'integer', 'exists:zones,id'],
            'dry_run' => ['sometimes', 'boolean'],
        ]);

        $report = $scheduler->materialise(
            from: $data['from'],
            to: $data['to'],
            userId: $request->user()?->id,
            zoneId: !empty($data['zone_id']) ? (int) $data['zone_id'] : null,
            dryRun: (bool) ($data['dry_run'] ?? false),
        );

        if ($request->wantsJson() && !$request->header('X-Inertia')) {
            return response()->json(['success' => true, 'report' => $report->toArray()]);
        }

        return back()->with('success', $report->summary());
    }

    // -----------------------------------------------------------------
    // Payload builders
    // -----------------------------------------------------------------

    /**
     * One pattern, shaped the way the page reads it.
     *
     * @return array<string, mixed>
     */
    private function patternPayload(GuardShiftPattern $pattern): array
    {
        $guard = $pattern->guardRelation;
        $template = $pattern->scheduleShift;

        return [
            'id' => (int) $pattern->id,
            'guard_id' => (int) $pattern->guard_id,
            'guard_name' => $guard?->name,
            'guard_type' => $guard?->guard_type,
            'zone_id' => $guard?->zone_id,
            'default_off_day' => $guard?->default_off_day,
            'rota_template_id' => $guard?->rota_template_id,
            'schedule_shift_id' => $pattern->schedule_shift_id ? (int) $pattern->schedule_shift_id : null,
            'shift_name' => $template?->name,
            'shift_start' => $template ? $this->clock($template->start_time) : null,
            'shift_end' => $template ? $this->clock($template->end_time) : null,
            'client_site_id' => $pattern->client_site_id ? (int) $pattern->client_site_id : null,
            'site_name' => $pattern->clientSite?->name,
            'shift_type' => (string) $pattern->shift_type,
            'effective_from' => $pattern->effective_from?->toDateString(),
            'effective_to' => $pattern->effective_to?->toDateString(),
            'is_active' => (bool) $pattern->is_active,
            'notes' => $pattern->notes,
        ];
    }

    /**
     * Active guards the pattern form can target.
     *
     * @return array<int, array<string, mixed>>
     */
    private function guardOptions(int $zoneId): array
    {
        return Guard::query()
            ->where('status', 'active')
            ->where('guard_type', 'permanent')
            ->when($zoneId, fn ($query) => $query->where('zone_id', $zoneId))
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id', 'guard_type', 'zone_id', 'default_off_day', 'rota_template_id'])
            ->map(fn (Guard $guard) => [
                'id' => (int) $guard->id,
                'name' => (string) $guard->name,
                'employee_id' => $guard->employee_id,
                'guard_type' => $guard->guard_type,
                'zone_id' => $guard->zone_id,
                'default_off_day' => $guard->default_off_day,
                'rota_template_id' => $guard->rota_template_id,
            ])
            ->all();
    }

    /**
     * Active guards shown in the relief/standby-only sections.
     *
     * @return array<int, array<string, mixed>>
     */
    private function guardOptionsByType(int $zoneId, string $guardType): array
    {
        return Guard::query()
            ->where('status', 'active')
            ->where('guard_type', $guardType)
            ->when($zoneId, fn ($query) => $query->where('zone_id', $zoneId))
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id', 'guard_type', 'zone_id'])
            ->map(fn (Guard $guard) => [
                'id' => (int) $guard->id,
                'name' => (string) $guard->name,
                'employee_id' => $guard->employee_id,
                'guard_type' => $guard->guard_type,
                'zone_id' => $guard->zone_id,
            ])
            ->all();
    }

    // -----------------------------------------------------------------
    // Validation and small helpers
    // -----------------------------------------------------------------

    /**
     * The pattern form's rules, and the normalised values they produce.
     *
     * `effective_from` is normalised to a date string before the unique rule
     * runs, because the column is a DATE and the unique index is
     * (guard_id, effective_from): a submitted "2026-10-06 00:00:00" and a stored
     * "2026-10-06" are the same row but not the same string to the database.
     *
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?GuardShiftPattern $existing = null): array
    {
        $guardId = (int) $request->input('guard_id');
        $effectiveFrom = $request->input('effective_from')
            ? Carbon::parse($request->input('effective_from'))->toDateString()
            : null;

        $request->merge(['effective_from' => $effectiveFrom]);

        $data = $request->validate([
            'guard_id' => [
                'required',
                'integer',
                Rule::exists('guards', 'id')->where('guard_type', 'permanent')->where('status', 'active'),
                Rule::unique('guard_shift_patterns', 'guard_id')
                    ->where(fn ($query) => $query->where('is_active', true))
                    ->ignore($existing?->id),
            ],
            'schedule_shift_id' => [
                'required',
                'integer',
                Rule::exists('schedule_shifts', 'id')
                    ->where('status', 'active')
                    ->where('is_global', true),
            ],
            'client_site_id' => ['nullable', 'integer', 'exists:client_sites,id'],
            'effective_from' => [
                'required',
                'date',
                Rule::unique('guard_shift_patterns', 'effective_from')
                    ->where(fn ($query) => $query->where('guard_id', $guardId))
                    ->ignore($existing?->id),
            ],
            'effective_to' => ['nullable', 'date', 'after_or_equal:effective_from'],
            'is_active' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'default_off_day' => ['required', 'integer', 'between:0,6'],
        ]);

        $data['is_active'] = (bool) ($data['is_active'] ?? true);
        $data['shift_type'] = (string) (ShiftTemplate::query()
            ->whereKey($data['schedule_shift_id'])
            ->value('shift_type') ?? 'day');

        return $data;
    }

    /**
     * Apply the weekly off day and retire the guard's rota-template schedule.
     *
     * @param array<string, mixed> $data
     */
    private function applyWeeklyOffDay(array $data): void
    {
        Guard::query()
            ->whereKey((int) $data['guard_id'])
            ->update([
                'default_off_day' => $data['default_off_day'] ?? null,
                'rota_template_id' => null,
            ]);
    }

    /** The `HH:MM` part of a stored time, for the wire. */
    private function clock(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return Carbon::parse($value)->format('H:i');
    }

    /**
     * Order and bound the availability window.
     *
     * @return array{0: string, 1: string}
     */
    private function previewWindow(string $start, string $end): array
    {
        $from = Carbon::parse($start)->startOfDay();
        $to = Carbon::parse($end)->startOfDay();

        if ($to->lessThan($from)) {
            [$from, $to] = [$to, $from];
        }

        if ($from->diffInDays($to) > self::MAX_PREVIEW_DAYS) {
            $to = $from->copy()->addDays(self::MAX_PREVIEW_DAYS);
        }

        return [$from->toDateString(), $to->toDateString()];
    }

    /**
     * Every date in a window, inclusive.
     *
     * @return array<int, string>
     */
    private function dateRange(string $start, string $end): array
    {
        $days = [];
        $cursor = Carbon::parse($start)->startOfDay();
        $last = Carbon::parse($end)->startOfDay();

        while ($cursor->lessThanOrEqualTo($last)) {
            $days[] = $cursor->toDateString();
            $cursor->addDay();
        }

        return $days;
    }
}
