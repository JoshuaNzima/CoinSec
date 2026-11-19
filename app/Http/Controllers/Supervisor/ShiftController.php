<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\ShiftRequest;
use App\Http\Requests\Supervisor\StoreShiftRequest;
use App\Http\Requests\Supervisor\UpdateShiftRequest;
use App\Models\Guards\GuardAssignment;
use App\Models\Guards\Shift;
use App\Models\User;
use App\Services\GuardScopingService;
use App\Services\SupervisorPickerService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaPage;

/**
 * The supervisor shift surface.
 *
 * Supervisor Improvement Plan, Phase 3.1. This repairs break B2 in the plan:
 * `supervisor.shifts` used to render a React page that does not exist, so the
 * route 500'd. It now renders the real shift manager and the whole shift
 * lifecycle (schedule / edit / start / end / cancel / delete) lives here.
 *
 * One rule bounds every method: a shift is only reachable when its guard is in
 * the caller's own pool (`guards.supervisor_id = auth id`, as resolved by
 * GuardScopingService). Anything else is a 404, never a 403, so the surface
 * cannot be used to probe for other supervisors' shifts.
 */
class ShiftController extends Controller
{
    private const PER_PAGE = 20;

    /**
     * The shifts.source value written on every row this surface books. It is one
     * of the values the column documents, so the row stays recognisable as a
     * human roster entry beside assignment_generated and weekly_planner rows.
     */
    private const SOURCE = 'manual_roster_entry';

    /**
     * A shift can no longer be edited or deleted once it reaches one of these.
     *
     * @var array<int, string>
     */
    private const LOCKED_STATUSES = ['in_progress', 'completed'];

    /**
     * @var array<int, string>
     */
    private const STATUSES = ['scheduled', 'in_progress', 'completed', 'cancelled'];

    public function __construct(
        private readonly GuardScopingService $scopingService,
        private readonly SupervisorPickerService $pickerService,
    ) {}

    /**
     * Paginated shifts for the caller's guard pool, with today/week counters.
     */
    public function index(Request $request): InertiaPage
    {
        $user = Auth::user();
        $filters = $this->validatedFilters($request);

        $shifts = $this->managedShiftQuery($user)
            ->with(['guardRelation:id,name,employee_id', 'clientSite:id,name'])
            ->when(
                ! empty($filters['date']),
                fn (Builder $query) => $query->whereDate('date', $filters['date'])
            )
            ->when(
                ! empty($filters['from']),
                fn (Builder $query) => $query->whereDate('date', '>=', $filters['from'])
            )
            ->when(
                ! empty($filters['to']),
                fn (Builder $query) => $query->whereDate('date', '<=', $filters['to'])
            )
            ->when(
                ! empty($filters['status']),
                fn (Builder $query) => $query->where('status', $filters['status'])
            )
            ->when(
                ! empty($filters['guard_id']),
                fn (Builder $query) => $query->where('guard_id', (int) $filters['guard_id'])
            )
            ->when(
                ! empty($filters['site_id']),
                fn (Builder $query) => $query->where('client_site_id', (int) $filters['site_id'])
            )
            ->orderByDesc('date')
            ->orderByDesc('start_time')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn (Shift $shift) => $this->toRow($shift));

        return Inertia::render('Supervisor/Shifts/Index', [
            'shifts' => $shifts,
            'stats' => $this->stats($user),
            'filters' => [
                'date' => $filters['date'] ?? null,
                'from' => $filters['from'] ?? null,
                'to' => $filters['to'] ?? null,
                'status' => $filters['status'] ?? null,
                'guard_id' => isset($filters['guard_id']) ? (int) $filters['guard_id'] : null,
                'site_id' => isset($filters['site_id']) ? (int) $filters['site_id'] : null,
            ],
            'guards' => $this->pickerService->managedGuards($user),
            'sites' => $this->pickerService->managedSites($user),
            'shiftMeta' => [
                'types' => ShiftRequest::typeOptions(),
                'statuses' => self::STATUSES,
            ],
            'roleType' => $this->scopingService->getRoleType($user),
            'isSergeant' => $this->scopingService->isSergeant($user),
        ]);
    }

    /**
     * Schedule a shift, optionally posting the guard to the site as well.
     */
    public function store(StoreShiftRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $window = $request->normalisedWindow($validated);

        Shift::create([
            'guard_id' => (int) $validated['guard_id'],
            'client_site_id' => (int) $validated['client_site_id'],
            'assigned_by' => (int) Auth::id(),
            'date' => $validated['date'],
            'start_time' => $window['start'],
            'end_time' => $window['end'],
            'shift_type' => $validated['shift_type'],
            'source' => self::SOURCE,
            'instructions' => $validated['instructions'] ?? null,
            'notes' => $validated['notes'] ?? null,
            'status' => 'scheduled',
        ]);

        if ($request->boolean('assign_site')) {
            $this->assignGuardToSite(
                (int) $validated['guard_id'],
                (int) $validated['client_site_id'],
                (string) $validated['date'],
                $validated['assignment_type'] ?? null
            );
        }

        return redirect()
            ->route('supervisor.shifts.index')
            ->with('success', 'Shift scheduled.');
    }

    /**
     * Edit a shift that has not started yet.
     */
    public function update(UpdateShiftRequest $request, int $shift): RedirectResponse
    {
        $model = $this->resolveManagedShift($shift);

        if (in_array($model->status, self::LOCKED_STATUSES, true)) {
            return back()->withErrors([
                'shift' => 'This shift has already started and can no longer be edited.',
            ]);
        }

        $validated = $request->validated();
        $window = $request->normalisedWindow($validated);

        $model->update([
            'guard_id' => (int) $validated['guard_id'],
            'client_site_id' => (int) $validated['client_site_id'],
            'date' => $validated['date'],
            'start_time' => $window['start'],
            'end_time' => $window['end'],
            'shift_type' => $validated['shift_type'],
            'instructions' => $validated['instructions'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Shift updated.');
    }

    /**
     * Start a shift: marks it in progress and opens the attendance row.
     */
    public function start(int $shift): RedirectResponse
    {
        $model = $this->resolveManagedShift($shift);

        if (! $model->start((int) Auth::id())) {
            return back()->withErrors([
                'shift' => 'This shift cannot be started. It must be scheduled for today, inside its start window.',
            ]);
        }

        return back()->with('success', 'Shift started.');
    }

    /**
     * End a shift: closes it and computes any overtime on the attendance row.
     */
    public function end(int $shift): RedirectResponse
    {
        $model = $this->resolveManagedShift($shift);

        if (! $model->end()) {
            return back()->withErrors([
                'shift' => 'This shift cannot be ended. It must be in progress and started today.',
            ]);
        }

        return back()->with('success', 'Shift ended.');
    }

    /**
     * Cancel a shift with a required reason.
     */
    public function cancel(Request $request, int $shift): RedirectResponse
    {
        $model = $this->resolveManagedShift($shift);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:' . ShiftRequest::MAX_NOTES],
        ], [
            'reason.required' => 'Give a reason before cancelling a shift.',
            'reason.min' => 'Give a little more detail in the cancellation reason.',
        ]);

        if (! $model->cancel((string) $validated['reason'])) {
            return back()->withErrors([
                'shift' => 'This shift can no longer be cancelled.',
            ]);
        }

        return back()->with('success', 'Shift cancelled.');
    }

    /**
     * Delete a shift that has not started. Soft delete, so the row is recoverable.
     */
    public function destroy(int $shift): RedirectResponse
    {
        $model = $this->resolveManagedShift($shift);

        if ($model->status !== 'scheduled') {
            return back()->withErrors([
                'shift' => 'Only a shift that has not started can be deleted.',
            ]);
        }

        $model->delete();

        return redirect()
            ->route('supervisor.shifts.index')
            ->with('success', 'Shift deleted.');
    }

    /*
    |--------------------------------------------------------------------------
    | Scoping and querying
    |--------------------------------------------------------------------------
    */

    /**
     * Validate the list filters, so a bad status can never reach the query.
     *
     * @return array<string, mixed>
     */
    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'date' => ['nullable', 'date'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'status' => ['nullable', Rule::in(self::STATUSES)],
            'guard_id' => ['nullable', 'integer'],
            'site_id' => ['nullable', 'integer'],
        ]);
    }

    /**
     * The one scoped shift query every method shares: only shifts whose guard is
     * in the caller's pool. An empty pool yields no rows, never every row.
     */
    private function managedShiftQuery(User $user): Builder
    {
        $guardIds = array_map(
            static fn ($id): int => (int) $id,
            $this->scopingService->getManagedGuardIds($user)
        );

        return Shift::query()->whereIn('guard_id', $guardIds);
    }

    /**
     * Resolve a shift inside the caller's pool, or 404.
     *
     * findOrFail on a scoped query is deliberate: an out-of-pool id must look
     * exactly like a non-existent one, otherwise the endpoint leaks the
     * existence of other supervisors' shifts.
     */
    private function resolveManagedShift(int $shiftId): Shift
    {
        return $this->managedShiftQuery(Auth::user())->findOrFail($shiftId);
    }

    /**
     * Today / this-week / per-status counts for the stat tiles, in one aggregate
     * query rather than five separate ones.
     *
     * @return array<string, int>
     */
    private function stats(User $user): array
    {
        $today = Carbon::today();
        $weekStart = $today->copy()->startOfWeek();
        $weekEnd = $today->copy()->endOfWeek();

        $row = $this->managedShiftQuery($user)
            ->selectRaw("
                SUM(CASE WHEN date = ? THEN 1 ELSE 0 END) as today_count,
                SUM(CASE WHEN date BETWEEN ? AND ? THEN 1 ELSE 0 END) as week_count,
                SUM(CASE WHEN status = 'scheduled' THEN 1 ELSE 0 END) as scheduled_count,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
            ", [
                $today->toDateString(),
                $weekStart->toDateString(),
                $weekEnd->toDateString(),
            ])
            ->first();

        return [
            'today' => (int) ($row->today_count ?? 0),
            'this_week' => (int) ($row->week_count ?? 0),
            'scheduled' => (int) ($row->scheduled_count ?? 0),
            'in_progress' => (int) ($row->in_progress_count ?? 0),
            'completed' => (int) ($row->completed_count ?? 0),
            'cancelled' => (int) ($row->cancelled_count ?? 0),
        ];
    }

    /**
     * One shift, shaped for the list and the detail dialog.
     *
     * @return array<string, mixed>
     */
    private function toRow(Shift $shift): array
    {
        $status = (string) $shift->status;

        return [
            'id' => $shift->id,
            'guard' => $shift->guardRelation ? [
                'id' => $shift->guardRelation->id,
                'name' => $shift->guardRelation->name,
                'employee_id' => $shift->guardRelation->employee_id,
            ] : null,
            'site' => $shift->clientSite ? [
                'id' => $shift->clientSite->id,
                'name' => $shift->clientSite->name,
            ] : null,
            'date' => $shift->date?->format('Y-m-d'),
            'start_time' => $shift->start_time?->format('H:i'),
            'end_time' => $shift->end_time?->format('H:i'),
            'actual_start_time' => $shift->actual_start_time?->format('H:i'),
            'actual_end_time' => $shift->actual_end_time?->format('H:i'),
            'shift_type' => $shift->shift_type,
            'status' => $status,
            'status_badge' => $shift->status_badge,
            'instructions' => $shift->instructions,
            'notes' => $shift->notes,
            'reason_for_cancellation' => $shift->reason_for_cancellation,
            'is_overtime' => (bool) $shift->is_overtime,
            'overtime_hours' => $shift->overtime_hours !== null ? (float) $shift->overtime_hours : null,
            'can_start' => (bool) $shift->can_start,
            'can_end' => (bool) $shift->can_end,
            'can_cancel' => (bool) $shift->can_cancel,
            'can_edit' => ! in_array($status, self::LOCKED_STATUSES, true),
        ];
    }

    /**
     * Post a guard to a site, closing the assignment it replaces.
     *
     * Mirrors Guards\AssignmentController::assign() on purpose so the shift form
     * and the assignments page produce identical rows for the same action.
     */
    private function assignGuardToSite(
        int $guardId,
        int $siteId,
        string $startDate,
        ?string $assignmentType
    ): void {
        GuardAssignment::query()
            ->where('guard_id', $guardId)
            ->where('is_active', true)
            ->whereNull('end_date')
            ->where('client_site_id', '!=', $siteId)
            ->update([
                'end_date' => $startDate,
                'is_active' => false,
            ]);

        GuardAssignment::updateOrCreate(
            [
                'guard_id' => $guardId,
                'client_site_id' => $siteId,
                'is_active' => true,
            ],
            [
                'assigned_by' => (int) Auth::id(),
                'start_date' => $startDate,
                'end_date' => null,
                'assignment_type' => $assignmentType ?? 'permanent',
            ]
        );
    }
}
