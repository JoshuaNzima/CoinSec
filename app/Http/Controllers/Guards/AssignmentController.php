<?php

namespace App\Http\Controllers\Guards;

use App\Http\Controllers\Controller;
use App\Models\Guards\ClientSite;
use App\Models\Guards\GuardAssignment;
use App\Models\User;
use App\Services\GuardScopingService;
use App\Services\SupervisorPickerService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response as InertiaPage;

/**
 * Guard-to-site assignment for supervisors.
 *
 * Supervisor Improvement Plan, Phase 3.1: the actions here are tightened to the
 * supervisor's own guard pool and their own sites, so the assignments page and
 * the shift flow (Supervisor\ShiftController) enforce one rule instead of two.
 *
 * The route group also admits admin and super_admin (see routes/web.php), and
 * those roles have no guard pool of their own. They therefore keep the
 * unscoped behaviour; only supervisor and sergeant callers are constrained.
 */
class AssignmentController extends Controller
{
    public function __construct(
        private readonly GuardScopingService $scopingService,
        private readonly SupervisorPickerService $pickerService,
    ) {}

    /**
     * The assignment board: the caller's guards and the sites they may use.
     */
    public function index(): InertiaPage
    {
        $user = Auth::user();

        $guards = $this->scopingService
            ->getManagedGuardQuery($user)
            ->with('currentAssignmentRelation.site.client')
            ->get()
            ->map(function ($guard) {
                $assignment = $guard->currentAssignmentRelation;

                $guard->current_assignment = $assignment ? [
                    'id' => $assignment->id,
                    'site_name' => $assignment->site?->name,
                    'client_name' => $assignment->site?->client?->name,
                    'start_date' => $assignment->start_date,
                    'end_date' => $assignment->end_date,
                    'assignment_type' => $assignment->assignment_type,
                ] : null;

                return $guard;
            });

        return Inertia::render('Supervisor/Assignments', [
            'guards' => $guards,
            'sites' => $this->pickableSites($user),
        ]);
    }

    /**
     * Post a guard to a site, closing the assignment it replaces.
     */
    public function assign(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'guard_id' => ['required', 'exists:guards,id'],
            'client_site_id' => ['required', 'exists:client_sites,id'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'assignment_type' => ['required', 'in:permanent,temporary'],
        ]);

        $user = Auth::user();
        $guardId = (int) $validated['guard_id'];
        $siteId = (int) $validated['client_site_id'];

        // Scope for supervisor and sergeant only: decision 3 of the plan says
        // they write assignments inside their own pool, and nowhere else.
        if ($this->isScopedManager($user)) {
            if (! in_array($guardId, $this->pickerService->managedGuardIds($user), true)) {
                throw new AuthorizationException(
                    'You can only assign guards you manage.'
                );
            }

            if (! in_array($siteId, $this->pickerService->managedSiteIds($user), true)) {
                throw new AuthorizationException('That site is not within your scope.');
            }
        }

        // End previous assignment if any
        GuardAssignment::where('guard_id', $guardId)
            ->where('is_active', true)
            ->whereNull('end_date')
            ->update([
                'end_date' => $validated['start_date'],
                'is_active' => false,
            ]);

        GuardAssignment::create([
            'guard_id' => $guardId,
            'client_site_id' => $siteId,
            'assigned_by' => Auth::id(),
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'] ?? null,
            'assignment_type' => $validated['assignment_type'],
            'is_active' => true,
        ]);

        return redirect()->back()->with('success', 'Guard assigned successfully.');
    }

    /**
     * End an assignment. Out-of-pool assignments are a 404, not a 403, so the
     * endpoint cannot be used to probe for other supervisors' assignments.
     */
    public function unassign(int $assignment): RedirectResponse
    {
        $model = $this->resolveAssignment($assignment);

        $model->update([
            'end_date' => now()->toDateString(),
            'is_active' => false,
        ]);

        return redirect()->back()->with('success', 'Guard unassigned successfully.');
    }

    /**
     * Sites offered in the picker.
     *
     * For a supervisor that is their managed sites plus any site their guards
     * are already posted to, so a guard placed by Control Room stays
     * reassignable. For admin roles it stays every site of an active client.
     *
     * @return \Illuminate\Support\Collection<int, ClientSite>
     */
    private function pickableSites(User $user): \Illuminate\Support\Collection
    {
        $siteIds = $this->isScopedManager($user)
            ? $this->pickerService->schedulableSiteIds($user)
            : null;

        return ClientSite::query()
            ->with('client')
            ->whereHas('client', fn ($query) => $query->where('status', 'active'))
            ->when($siteIds !== null, fn ($query) => $query->whereIn('id', $siteIds))
            ->get()
            ->map(function (ClientSite $site) {
                $site->full_name = ($site->client?->name ?? 'Unknown') . ' - ' . $site->name;

                return $site;
            });
    }

    /**
     * Resolve an assignment the caller is allowed to end.
     */
    private function resolveAssignment(int $assignmentId): GuardAssignment
    {
        $user = Auth::user();

        if (! $this->isScopedManager($user)) {
            return GuardAssignment::query()->findOrFail($assignmentId);
        }

        $guardIds = $this->pickerService->managedGuardIds($user);

        return GuardAssignment::query()
            ->whereIn('guard_id', $guardIds)
            ->findOrFail($assignmentId);
    }

    /**
     * Whether this caller is bound by the supervisor guard pool.
     */
    private function isScopedManager(?User $user): bool
    {
        return $user !== null && $user->hasAnyRole(['supervisor', 'sergeant']);
    }
}
