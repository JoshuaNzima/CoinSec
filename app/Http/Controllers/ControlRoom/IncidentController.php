<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Incident;
use App\Models\User;
use App\Services\IncidentService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Spatie\Permission\Models\Role;

/**
 * The Control Room incident surface.
 *
 * The list, the detail view and the edit screen each render one payload the
 * frontend cluster types mirror exactly: `index` sends the paginator, the
 * taxonomy, the headline counts, the active filters and the `show_add` flag;
 * `show` sends the record, the taxonomy and the assign candidates. The page
 * components read them through `usePage<...PageProps>()` rather than casting,
 * so the shape here and the shape in
 * `resources/js/Pages/ControlRoom/Incidents/incidentTypes.ts` are one contract.
 */
class IncidentController extends Controller
{
    /**
     * The roles an incident can be assigned to.
     *
     * `assign()` validates `assigned_to` against the users table, and the detail
     * page needs the candidates to offer. The list matches the roles the flag
     * reviewer check trusts - the people who work the incident log.
     */
    private const ASSIGNABLE_ROLES = [
        'super_admin',
        'control_room_operator',
        'operations_officer',
        'supervisor',
    ];

    public function __construct(
        private readonly IncidentService $incidentService,
    ) {}

    /**
     * The incident log: filtered, paginated, with whole-table headline counts.
     *
     * Status, severity and "my reports" are server filters, so a link to
     * `?status=open` reaches the controller rather than being applied to the
     * page in front of the operator. The stats are computed over the whole
     * table, not the current page - the old page counted `incidents.data`, so
     * its tiles reported how many open incidents were on screen rather than how
     * many were in the log.
     */
    public function index(Request $request): InertiaResponse
    {
        $status = $request->filled('status') ? (string) $request->input('status') : '';
        $severity = $request->filled('severity') ? (string) $request->input('severity') : '';
        $search = $request->filled('search') ? trim((string) $request->input('search')) : '';
        $mine = $request->boolean('mine');

        $query = Incident::with(['reporter', 'assignedTo', 'guardRelation', 'client', 'clientSite']);

        if ($status !== '') {
            $query->where('status', $status);
        }

        if ($severity !== '') {
            $query->where('severity', $severity);
        }

        if ($search !== '') {
            $query->where(function ($scoped) use ($search) {
                $scoped->where('title', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('id', $search);
            });
        }

        if ($mine && $request->user()) {
            $query->where('reporter_id', $request->user()->id);
        }

        $incidents = $query->latest()->paginate(20)->withQueryString();

        return Inertia::render('ControlRoom/Incidents/Index', [
            'incidents' => $incidents,
            'incidentMeta' => config('incidents'),
            'stats' => [
                'total' => Incident::count(),
                'open' => Incident::where('status', 'open')->count(),
                'in_progress' => Incident::where('status', 'in_progress')->count(),
                'resolved' => Incident::where('status', 'resolved')->count(),
                'high_priority' => Incident::whereIn('severity', ['high', 'critical'])->count(),
            ],
            'filters' => [
                'status' => $status,
                'severity' => $severity,
                'search' => $search,
                'mine' => $mine,
            ],
            'showAdd' => $request->boolean('show_add'),
        ]);
    }

    /**
     * The deprecated create screen.
     *
     * The create form is a dialog on the index now; the action stays because
     * `Route::resource` registers it, and it forwards the flag the dialog opens
     * on rather than dead-ending.
     */
    public function create(): RedirectResponse
    {
        return redirect()->route('control-room.incidents.index', ['show_add' => 1]);
    }

    public function store(Request $request): RedirectResponse
    {
        $incident = $this->incidentService->create($request);

        return redirect()->route('control-room.incidents.show', $incident)
            ->withSuccess('Incident created successfully.');
    }

    /**
     * One incident: the record, its timeline and the assign candidates.
     */
    public function show(Incident $incident): InertiaResponse
    {
        $incident->load([
            'reporter',
            'assignedTo',
            'guardRelation',
            'client',
            'clientSite',
            'comments.user',
            'resolvedBy',
        ]);

        return Inertia::render('ControlRoom/Incidents/Show', [
            'incident' => $incident,
            'incidentMeta' => config('incidents'),
            'assignableUsers' => $this->assignableUsers(),
        ]);
    }

    public function print(Incident $incident): InertiaResponse
    {
        $incident->load(['reporter', 'assignedTo', 'guardRelation', 'client', 'clientSite', 'comments.user', 'resolvedBy']);

        return Inertia::render('ControlRoom/Incidents/Print', [
            'incident' => $incident,
        ]);
    }

    public function pdf(Incident $incident): Response
    {
        $incident->load(['reporter', 'assignedTo', 'guardRelation', 'client', 'clientSite', 'comments.user', 'resolvedBy']);

        $file = sprintf('Incident-%s.pdf', $incident->id);

        return Pdf::loadView('pdf.incident', [
            'incident' => $incident,
            'appName' => config('app.name'),
        ])->setPaper('a4', 'portrait')->download($file);
    }

    public function edit(Incident $incident): InertiaResponse
    {
        $incident->load(['client', 'clientSite']);

        return Inertia::render('ControlRoom/Incidents/Edit', [
            'incident' => $incident,
            'incidentMeta' => config('incidents'),
        ]);
    }

    public function update(Request $request, Incident $incident): RedirectResponse
    {
        $this->incidentService->update($request, $incident);

        return redirect()->route('control-room.incidents.show', $incident)
            ->withSuccess('Incident updated successfully.');
    }

    public function destroy(Incident $incident): RedirectResponse
    {
        $this->incidentService->delete($incident);

        return redirect()->route('control-room.incidents.index')
            ->withSuccess('Incident deleted successfully.');
    }

    public function escalate(Incident $incident): RedirectResponse
    {
        $this->incidentService->escalate($incident);

        return back()->withSuccess('Incident escalated successfully.');
    }

    public function resolve(Incident $incident): RedirectResponse
    {
        $this->incidentService->resolve($incident);

        return back()->withSuccess('Incident resolved successfully.');
    }

    public function assign(Request $request, Incident $incident): RedirectResponse
    {
        $validated = $request->validate([
            'assigned_to' => 'required|exists:users,id',
        ]);

        $this->incidentService->assign($incident, (int) $validated['assigned_to']);

        return back()->withSuccess('Incident assigned successfully.');
    }

    /**
     * The users an incident may be assigned to, in display order.
     *
     * Scoped to the control-room roles rather than every account: the point of
     * the picker is to hand the incident to someone who works the log.
     *
     * Only roles that exist are queried. Spatie's `role()` scope throws
     * `RoleDoesNotExist` for a name with no row rather than ignoring it, so
     * passing the whole list would 500 the detail page on any install where a
     * role has been renamed or has not been seeded yet.
     *
     * @return array<int, array{id: int, name: string}>
     */
    private function assignableUsers(): array
    {
        $roles = Role::query()
            ->whereIn('name', self::ASSIGNABLE_ROLES)
            ->pluck('name')
            ->all();

        if ($roles === []) {
            return [];
        }

        return User::role($roles)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (User $user) => ['id' => $user->id, 'name' => $user->name])
            ->all();
    }
}
