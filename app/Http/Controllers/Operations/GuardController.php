<?php

namespace App\Http\Controllers\Operations;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Operations Guard Controller
 * Provides guard viewing access for operations team
 */
class GuardController extends Controller
{
    public function index(Request $request): Response
    {
        $canViewInactive = $this->canViewInactive($request);
        $view = $canViewInactive && $request->input('view') === 'inactive' ? 'inactive' : 'active';
        $activeStatuses = Guard::ACTIVE_STATUSES;
        $inactiveStatuses = $canViewInactive ? Guard::INACTIVE_STATUSES : [];
        $viewStatuses = $view === 'inactive' ? $inactiveStatuses : $activeStatuses;
        $status = in_array($request->input('status'), $viewStatuses, true)
            ? $request->input('status')
            : null;

        $baseQuery = Guard::query();
        $guards = (clone $baseQuery)
            ->with([
                'supervisor',
                'zone',
                'currentAssignmentRelation.clientSite',
                'currentAssignmentRelation.clientSite.client',
                'currentAssignmentRelation.clientSite.zone',
            ])
            ->whereIn('status', $viewStatuses)
            ->when($status, fn($q, $status) => $q->where('status', $status))
            ->paginate(20)
            ->withQueryString();

        $guards->getCollection()->transform(function (Guard $guard) {
            $site = $guard->currentAssignmentRelation?->clientSite;

            return [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'status' => $guard->status,
                'site' => $site ? [
                    'id' => $site->id,
                    'name' => $site->name,
                ] : null,
                'supervisor' => $guard->supervisor ? [
                    'id' => $guard->supervisor->id,
                    'name' => $guard->supervisor->name,
                ] : null,
                'zone' => $guard->zone ? [
                    'id' => $guard->zone->id,
                    'name' => $guard->zone->name,
                ] : null,
            ];
        });

        return Inertia::render('Operations/Guards/Index', [
            'guards' => $guards,
            'filters' => ['status' => $status, 'view' => $view],
            'canViewInactive' => $canViewInactive,
            'stats' => [
                'active' => (clone $baseQuery)->whereIn('status', $activeStatuses)->count(),
                'inactive' => (clone $baseQuery)->whereIn('status', $inactiveStatuses)->count(),
            ],
        ]);
    }

    public function show(Request $request, Guard $guard): Response
    {
        abort_unless(
            $this->canViewInactive($request)
                || in_array($guard->status, Guard::ACTIVE_STATUSES, true),
            404
        );

        $guard->load([
            'supervisor',
            'zone',
            'currentAssignmentRelation.clientSite.client',
            'currentAssignmentRelation.clientSite.zone',
            'attendance' => fn($q) => $q->latest()->take(10),
        ]);

        $site = $guard->currentAssignmentRelation?->clientSite;

        return Inertia::render('Operations/Guards/Show', [
            'guard' => [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'status' => $guard->status,
                'site' => $site ? [
                    'id' => $site->id,
                    'name' => $site->name,
                ] : null,
                'supervisor' => $guard->supervisor ? [
                    'id' => $guard->supervisor->id,
                    'name' => $guard->supervisor->name,
                ] : null,
                'zone' => $guard->zone ? [
                    'id' => $guard->zone->id,
                    'name' => $guard->zone->name,
                ] : null,
                'attendance' => $guard->attendance,
            ],
        ]);
    }

    private function canViewInactive(Request $request): bool
    {
        return $request->user()->hasAnyRole([
            'operations_officer',
            'operations_manager',
            'admin',
            'super_admin',
        ]);
    }
}
