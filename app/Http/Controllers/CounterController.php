<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\Requisition;
use App\Models\Approval;
use App\Models\Expense;
use App\Models\Ticket;
use App\Models\Incident;
use App\Models\Flag;
use App\Models\Down;
use App\Models\Alert;
use App\Models\BudgetRequest;
use App\Models\Task;
use App\Models\RequisitionBatch;
use App\Models\Guards\Attendance;
use App\Models\Guards\CheckpointScan;
use App\Models\Guards\GuardAssignment;
use App\Models\ChatSession;
use App\Services\HandoverService;

class CounterController extends Controller
{
    public function __construct(
        private readonly HandoverService $handoverService,
    ) {
    }

    /**
     * Supported sections for targeted polling.
     *
     * The `section` query parameter may be a single scope, a comma-separated
     * list of scopes (so the shell and a page can be served by ONE request),
     * or `all` for the full payload.
     *
     *   - 'all'          → Full payload (backward compatible default)
     *   - 'sidebar'      → Every counter rendered by the navigation shell /
     *                      QuickStats badges. Requested by the layout on every
     *                      page (see resources/js/config/navigation/sections/*).
     *   - 'requisitions' → Requisition batch + admin pending + my open
     *   - 'budgets'      → Budget pending + my open
     *   - 'control-room' → Tickets, incidents, flags, downs, alerts
     *   - 'attendance'   → Today attendance + downs + deployments
     *   - 'finance'      → Approvals + expense pending
     *   - 'assets'       → Handover outstanding
     *   - 'tasks'        → My open + overdue tasks
     *   - 'chat'         → Chat transfer pending
     *
     * Keys that more than one scope produces are assigned with `??=` so that
     * requesting several scopes together (e.g. `sidebar,attendance`) never
     * runs the same COUNT twice.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = now()->toDateString();

        $requested = (string) $request->query('section', 'all');
        $scopes = $requested === 'all'
            ? ['all']
            : array_values(array_unique(array_filter(array_map('trim', explode(',', $requested)))));

        $wants = static fn (string $scope): bool => in_array('all', $scopes, true)
            || in_array($scope, $scopes, true);

        $payload = ['success' => true];

        // ---------- SIDEBAR / SHELL ----------
        // Everything the navigation shell renders as a badge. The shell wraps
        // every authenticated page, so this scope is fetched on every page
        // load; it deliberately excludes the heavier attendance aggregation.
        if ($wants('sidebar')) {
            $payload['notifications_unread'] = $user->unreadNotifications()->count();
            $payload['tasks_my_open'] = Task::where('assigned_to', $user->id)
                ->whereIn('status', ['pending', 'in_progress'])->count();
            $payload['tasks_my_overdue'] = Task::where('assigned_to', $user->id)
                ->whereIn('status', ['pending', 'in_progress'])
                ->whereNotNull('due_date')->where('due_date', '<', $today)->count();

            // Finance approvals (shown in sidebar badge for many roles)
            $payload['finance_approvals_pending'] = Approval::pendingForUser($user->id)->count();

            // Chat transfers (shown in sidebar for CR ops, admins)
            $payload['chat_transfers_pending'] = $user->hasAnyRole(['control_room_operator', 'admin', 'super_admin'])
                ? ChatSession::where('status', ChatSession::STATUS_PENDING_TRANSFER)->count()
                : 0;

            // Requisition badges (My Requisitions, Approvals)
            $payload['requisitions_my_open'] = Requisition::where('requested_by', $user->id)
                ->whereIn('status', ['pending_admin', 'needs_revision', 'pending_disbursement', 'pending_funding'])->count();
            $payload['requisitions_pending_admin'] = $user->hasAnyRole(['admin', 'super_admin'])
                ? Requisition::where('status', 'pending_admin')->count()
                : 0;

            // Control Room badges (Tickets, Incidents, Flags, Downs, Alerts)
            $payload['control_tickets_open'] = Ticket::whereIn('status', ['open', 'in_progress', 'pending'])->count();
            $payload['control_incidents_open'] = Incident::whereNull('resolved_at')->count();
            $payload['control_flags_pending'] = Flag::where('status', 'pending_review')->count();
            $payload['control_downs_active'] = Down::whereNull('resolved_at')->count();
            $payload['alerts_active'] = Alert::whereNull('resolved_at')->count();

            // Assets badge (outstanding handovers)
            $payload['assets_handovers_outstanding'] = $this->handoverService->outstanding();

            // Supervisor / sergeant badges (Supervisor Improvement Plan, Phase 6.2).
            // Gated so no other role pays for the scoping query `visibleTo` runs.
            // `supervisor_open_incidents` is everything not yet resolved or
            // closed - the set a nav badge should draw attention to - and the
            // incidents page breaks the same set down per status.
            if ($user->hasAnyRole(['supervisor', 'sergeant'])) {
                $payload['supervisor_open_incidents'] = Incident::visibleTo($user)
                    ->whereNotIn('status', ['resolved', 'closed'])
                    ->count();

                $payload['supervisor_scans_today'] = CheckpointScan::where('supervisor_id', $user->id)
                    ->whereDate('scanned_at', $today)
                    ->count();
            }
        }

        // ---------- REQUISITIONS ----------
        if ($wants('requisitions')) {
            $payload['requisitions_my_open'] ??= Requisition::where('requested_by', $user->id)
                ->whereIn('status', ['pending_admin', 'needs_revision', 'pending_disbursement', 'pending_funding'])->count();
            $payload['requisitions_needs_revision'] = Requisition::where('requested_by', $user->id)
                ->where('status', 'needs_revision')->count();
            $payload['requisitions_pending_admin'] ??= $user->hasAnyRole(['admin', 'super_admin'])
                ? Requisition::where('status', 'pending_admin')->count()
                : 0;
            $payload['requisitions_pending_disbursement'] = $user->hasAnyRole(['asset_manager', 'assets_manager', 'super_admin'])
                ? Requisition::where('status', 'pending_disbursement')->count()
                : 0;
            $payload['requisition_batches_pending_ack'] = $user->hasAnyRole(['admin', 'super_admin'])
                ? RequisitionBatch::where('status', 'pending_ack')->count()
                : 0;
        }

        // ---------- BUDGETS ----------
        if ($wants('budgets')) {
            $payload['budgets_my_open'] = BudgetRequest::where('requested_by', $user->id)
                ->whereIn('status', ['pending_admin', 'needs_revision', 'pending_release'])->count();
            $payload['budgets_needs_revision'] = BudgetRequest::where('requested_by', $user->id)
                ->where('status', 'needs_revision')->count();
            $payload['budgets_pending_admin'] = $user->hasAnyRole(['admin', 'super_admin'])
                ? BudgetRequest::where('status', 'pending_admin')->count()
                : 0;
            $payload['budgets_pending_release'] = $user->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting', 'super_admin'])
                ? BudgetRequest::where('status', 'pending_release')->count()
                : 0;
        }

        // ---------- FINANCE ----------
        if ($wants('finance')) {
            $payload['finance_expenses_pending_mine'] = Expense::where('user_id', $user->id)
                ->where('status', 'pending')->count();
        }

        // ---------- CONTROL ROOM ----------
        if ($wants('control-room')) {
            $payload['control_tickets_open'] ??= Ticket::whereIn('status', ['open', 'in_progress', 'pending'])->count();
            $payload['control_incidents_open'] ??= Incident::whereNull('resolved_at')->count();
            $payload['control_flags_pending'] ??= Flag::where('status', 'pending_review')->count();
            $payload['control_downs_active'] ??= Down::whereNull('resolved_at')->count();
            $payload['alerts_active'] ??= Alert::whereNull('resolved_at')->count();
        }

        // ---------- ATTENDANCE / DOWNS ----------
        if ($wants('attendance')) {
            $payload['control_downs_active'] ??= Down::whereNull('resolved_at')->count();
            $payload['downs_open'] = (int) Down::where('status', 'open')->count();
            $payload['downs_escalated'] = (int) Down::where('status', 'escalated')->count();
            $payload['downs_resolved_today'] = (int) Down::where('status', 'resolved')->whereDate('resolved_at', $today)->count();
            $payload['attendance_absent_today'] = (int) Attendance::whereDate('date', $today)->where('status', 'absent')->count();
            $payload['attendance_covered_today'] = (int) Attendance::whereDate('date', $today)->where('status', 'covered')->count();
            $payload['attendance_checked_in_today'] = (int) Attendance::whereDate('date', $today)
                ->whereNotNull('check_in_time')->distinct('guard_id')->count('guard_id');
            $payload['deployments_today'] = (int) GuardAssignment::whereDate('created_at', $today)->count();
        }

        // ---------- ASSETS ----------
        if ($wants('assets')) {
            $payload['assets_handovers_outstanding'] ??= $this->handoverService->outstanding();
        }

        // ---------- TASKS ----------
        // Also covered by the sidebar scope, but returned standalone on request.
        if ($wants('tasks')) {
            $payload['tasks_my_open'] ??= Task::where('assigned_to', $user->id)
                ->whereIn('status', ['pending', 'in_progress'])->count();
            $payload['tasks_my_overdue'] ??= Task::where('assigned_to', $user->id)
                ->whereIn('status', ['pending', 'in_progress'])
                ->whereNotNull('due_date')->where('due_date', '<', $today)->count();
        }

        // ---------- CHAT ----------
        // Also covered by the sidebar scope, but returned standalone on request.
        if ($wants('chat')) {
            $payload['chat_transfers_pending'] ??= $user->hasAnyRole(['control_room_operator', 'admin', 'super_admin'])
                ? ChatSession::where('status', ChatSession::STATUS_PENDING_TRANSFER)->count()
                : 0;
        }

        return response()->json($payload);
    }
}
