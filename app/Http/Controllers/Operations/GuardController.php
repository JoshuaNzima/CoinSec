<?php

namespace App\Http\Controllers\Operations;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use Illuminate\Http\JsonResponse;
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
        $sort = (string) $request->input('sort', 'name');
        $sort = in_array($sort, ['name', 'employee_id', 'status'], true) ? $sort : 'name';
        $direction = strtolower((string) $request->input('dir', 'asc')) === 'desc' ? 'desc' : 'asc';
        $perPage = max(5, min((int) $request->input('per_page', 20), 100));
        $baseQuery = Guard::query();
        $guards = (clone $baseQuery)
            ->with([
                'supervisor',
                'zone',
                'grade',
                'currentAssignmentRelation.clientSite',
                'currentAssignmentRelation.clientSite.client',
                'currentAssignmentRelation.clientSite.zone',
            ])
            ->whereIn('status', $viewStatuses)
            ->when($status, fn($q, $status) => $q->where('status', $status))
            ->when($request->input('search'), function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('employee_id', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($request->input('guard_type'), fn ($query, $type) => $query->where('guard_type', $type))
            ->orderBy($sort, $direction)
            ->paginate($perPage)
            ->withQueryString();

        $guards->getCollection()->transform(function (Guard $guard) {
            $site = $guard->currentAssignmentRelation?->clientSite;

            return [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'phone' => $guard->phone,
                'status' => $guard->status,
                'guard_type' => $guard->guard_type,
                'active_assignment' => $site ? [
                    'site_id' => $site->id,
                    'site_name' => $site->name,
                    'client_name' => $site->client?->name,
                ] : null,
                'supervisor' => $guard->supervisor ? [
                    'id' => $guard->supervisor->id,
                    'name' => $guard->supervisor->name,
                ] : null,
                'zone' => $guard->zone ? [
                    'id' => $guard->zone->id,
                    'name' => $guard->zone->name,
                ] : null,
                'grade' => $guard->grade ? [
                    'id' => $guard->grade->id,
                    'name' => $guard->grade->name,
                ] : null,
            ];
        });

        $activeCount = (clone $baseQuery)->whereIn('status', $activeStatuses)->count();
        $inactiveCount = (clone $baseQuery)->whereIn('status', $inactiveStatuses)->count();
        $onDutyCount = (clone $baseQuery)->whereIn('status', $activeStatuses)->onDuty()->count();

        return Inertia::render('Guards/Index', [
            'mode' => 'operations',
            'guards' => $guards,
            'filters' => (object) [
                ...$request->only(['search', 'guard_type', 'sort', 'dir', 'per_page']),
                'status' => $status,
                ...($canViewInactive ? ['view' => $view] : []),
            ],
            'stats' => [
                'total' => (clone $baseQuery)->whereIn('status', $viewStatuses)->count(),
                'active' => $activeCount,
                'inactive' => $inactiveCount,
                'on_duty' => $onDutyCount,
                'off_duty' => max(0, $activeCount - $onDutyCount),
            ],
        ]);
    }

    public function showJson(Request $request, Guard $guard): JsonResponse
    {
        abort_unless(
            $this->canViewInactive($request)
                || in_array($guard->status, Guard::ACTIVE_STATUSES, true),
            404
        );

        $guard->load([
            'supervisor',
            'zone',
            'grade',
            'currentAssignmentRelation.clientSite.client',
            'attendance' => fn ($query) => $query->latest()->take(10),
        ]);
        $site = $guard->currentAssignmentRelation?->clientSite;

        return response()->json([
            'id' => $guard->id,
            'name' => $guard->name,
            'employee_id' => $guard->employee_id,
            'phone' => $guard->phone,
            'email' => $guard->email,
            'status' => $guard->status,
            'guard_type' => $guard->guard_type,
            'zone' => $guard->zone?->only(['id', 'name']),
            'grade' => $guard->grade?->only(['id', 'name', 'code']),
            'supervisor' => $guard->supervisor?->only(['id', 'name']),
            'current_assignment' => $site ? [
                'site' => [
                    'id' => $site->id,
                    'name' => $site->name,
                    'client' => $site->client?->only(['id', 'name']),
                ],
            ] : null,
            'attendance' => $guard->attendance,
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
