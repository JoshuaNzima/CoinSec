<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\EscalateIncidentRequest;
use App\Http\Requests\Supervisor\ResolveIncidentRequest;
use App\Http\Requests\Supervisor\StoreIncidentRequest;
use App\Models\Incident;
use App\Models\IncidentMedia;
use App\Models\User;
use App\Notifications\GenericDbNotification;
use App\Services\IncidentMediaService;
use App\Services\IncidentService;
use App\Services\SupervisorPickerService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaPage;

/**
 * The supervisor incident surface.
 *
 * Supervisor Improvement Plan, Phase 2.1. This is a second entry point into the
 * shared incidents module, never a fork of it: every write goes through
 * IncidentService into the same incidents table, so the Control Room sees a
 * supervisor incident the moment it is logged.
 *
 * Scoping rule (the reason this controller can exist safely): every read and
 * every action resolves the incident through Incident::visibleTo($user) first.
 * A miss is a 404, not a 403, so the endpoints never reveal whether an
 * out-of-scope incident id exists.
 */
class IncidentController extends Controller
{
    private const PER_PAGE = 20;

    /**
     * Who is told when a supervisor escalates an incident.
     *
     * @var array<int, string>
     */
    private const ESCALATION_NOTIFY_ROLES = [
        'control_room_operator',
        'operations_officer',
        'admin',
        'super_admin',
    ];

    public function __construct(
        private readonly IncidentService $incidentService,
        private readonly IncidentMediaService $mediaService,
        private readonly SupervisorPickerService $pickerService,
    ) {}

    /**
     * Scoped incident list with stat tiles behind a single aggregate query.
     */
    public function index(Request $request): InertiaPage
    {
        $user = Auth::user();
        $filters = $this->validatedFilters($request);

        $incidents = $this->filteredQuery($user, $filters)
            ->with([
                'reporter:id,name',
                'guardRelation:id,name,employee_id',
                'clientSite:id,name',
            ])
            ->latest()
            ->paginate(self::PER_PAGE)
            ->withQueryString();

        return Inertia::render('Supervisor/Incidents/Index', [
            'incidents' => $incidents,
            'stats' => $this->stats($user, $filters),
            'filters' => $filters,
            'incidentMeta' => $this->taxonomy(),
        ]);
    }

    /**
     * The log form, limited to the supervisor's own guard and site pool.
     */
    public function create(): InertiaPage
    {
        $user = Auth::user();

        return Inertia::render('Supervisor/Incidents/Create', [
            'guards' => $this->pickerService->managedGuards($user),
            'sites' => $this->pickerService->managedSites($user),
            'incidentMeta' => $this->taxonomy(),
        ]);
    }

    /**
     * Log an incident with its root cause, action plan and first evidence.
     */
    public function store(StoreIncidentRequest $request): RedirectResponse
    {
        $incident = $this->incidentService->logWithBrief($request);

        $this->storeUploadedMedia($request, $incident, IncidentMedia::STAGE_LOGGED);

        return redirect()
            ->route('supervisor.incidents.show', $incident->id)
            ->with('success', 'Incident logged successfully.');
    }

    /**
     * One incident with its brief, timeline and evidence grouped by stage.
     */
    public function show(int $incident): InertiaPage
    {
        $model = $this->resolveVisibleIncident($incident);

        return Inertia::render('Supervisor/Incidents/Show', [
            'incident' => $model,
            'mediaByStage' => $this->mediaByStage($model),
            'incidentMeta' => $this->taxonomy(),
        ]);
    }

    /**
     * Escalate an incident, capturing what has been done so far.
     */
    public function escalate(EscalateIncidentRequest $request, int $incident): RedirectResponse
    {
        $model = $this->resolveVisibleIncident($incident);

        $this->incidentService->escalateWithBrief($model, $request->validated());

        $this->storeUploadedMedia($request, $model, IncidentMedia::STAGE_ESCALATED);

        $this->notifyEscalation($model->refresh());

        return back()->with('success', 'Incident escalated.');
    }

    /**
     * Resolve an incident, capturing how it was closed out.
     */
    public function resolve(ResolveIncidentRequest $request, int $incident): RedirectResponse
    {
        $model = $this->resolveVisibleIncident($incident);

        $this->incidentService->resolveWithBrief(
            $model,
            $request->validated(),
            (int) Auth::id()
        );

        $this->storeUploadedMedia($request, $model, IncidentMedia::STAGE_RESOLVED);

        return back()->with('success', 'Incident resolved.');
    }

    /**
     * Attach more files to an existing incident at a chosen stage.
     */
    public function storeMedia(Request $request, int $incident): RedirectResponse
    {
        $request->validate([
            'stage' => ['required', Rule::in(IncidentMedia::STAGES)],
            'media' => $this->mediaService->batchRules(),
            'media.*' => $this->mediaService->fileRules(),
            'media_captions' => ['nullable', 'array'],
            'media_captions.*' => ['nullable', 'string', 'max:255'],
        ]);

        $model = $this->resolveVisibleIncident($incident);

        $stored = $this->mediaService->store(
            $model,
            $this->uploadedFiles($request),
            (string) $request->input('stage'),
            (int) Auth::id(),
            (array) $request->input('media_captions', [])
        );

        return back()->with('success', count($stored) . ' attachment(s) added.');
    }

    /**
     * Remove one attachment, file and row.
     */
    public function destroyMedia(IncidentMedia $media): RedirectResponse
    {
        // Resolving the parent incident first is what enforces the scope: an
        // attachment on an out-of-scope incident is a 404, not a 403.
        $this->resolveVisibleIncident((int) $media->incident_id);

        $this->mediaService->delete($media);

        return back()->with('success', 'Attachment removed.');
    }

    /**
     * Download the incident document, matching the Control Room PDF exactly.
     */
    public function pdf(int $incident): HttpResponse
    {
        $model = $this->resolveVisibleIncident($incident);

        $pdf = Pdf::loadView('pdf.incident', [
            'incident' => $model,
            'appName' => config('app.name'),
        ])->setPaper('a4', 'portrait');

        return $pdf->download(sprintf('Incident-%s.pdf', $model->id));
    }

    /**
     * Print view, reusing the Control Room print page component.
     */
    public function print(int $incident): InertiaPage
    {
        return Inertia::render('ControlRoom/Incidents/Print', [
            'incident' => $this->resolveVisibleIncident($incident),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Scoping and querying
    |--------------------------------------------------------------------------
    */

    /**
     * Validate the list filters against the shared taxonomy.
     *
     * @return array<string, mixed>
     */
    private function validatedFilters(Request $request): array
    {
        return $request->validate([
            'status' => ['nullable', Rule::in(config('incidents.statuses'))],
            'severity' => ['nullable', Rule::in(config('incidents.severities'))],
            'type' => ['nullable', Rule::in(config('incidents.types'))],
            'site' => ['nullable', 'integer'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);
    }

    /**
     * The one scoped, filtered incident query the list and the stat tiles share.
     *
     * @param  array<string, mixed>  $filters
     */
    private function filteredQuery(User $user, array $filters): Builder
    {
        return Incident::query()
            ->visibleTo($user)
            ->when(
                ! empty($filters['status']),
                fn (Builder $query) => $query->where('status', $filters['status'])
            )
            ->when(
                ! empty($filters['severity']),
                fn (Builder $query) => $query->where('severity', $filters['severity'])
            )
            ->when(
                ! empty($filters['type']),
                fn (Builder $query) => $query->where('type', $filters['type'])
            )
            ->when(
                ! empty($filters['site']),
                fn (Builder $query) => $query->where('client_site_id', (int) $filters['site'])
            )
            ->when(
                ! empty($filters['from']),
                fn (Builder $query) => $query->whereDate('created_at', '>=', $filters['from'])
            )
            ->when(
                ! empty($filters['to']),
                fn (Builder $query) => $query->whereDate('created_at', '<=', $filters['to'])
            );
    }

    /**
     * Workflow counts for the stat tiles, in one aggregate query rather than four.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, int>
     */
    private function stats(User $user, array $filters): array
    {
        $row = $this->filteredQuery($user, $filters)
            ->selectRaw("
                COUNT(*) as total_count,
                SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_count,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_count,
                SUM(CASE WHEN status = 'escalated' THEN 1 ELSE 0 END) as escalated_count,
                SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved_count
            ")
            ->first();

        return [
            'total' => (int) ($row->total_count ?? 0),
            'open' => (int) ($row->open_count ?? 0),
            'in_progress' => (int) ($row->in_progress_count ?? 0),
            'escalated' => (int) ($row->escalated_count ?? 0),
            'resolved' => (int) ($row->resolved_count ?? 0),
        ];
    }

    /**
     * Resolve an incident inside the caller's scope, or 404.
     *
     * findOrFail on a scoped query is deliberate: an out-of-scope id must look
     * exactly like a non-existent one, otherwise the endpoint leaks the
     * existence of other supervisors' incidents.
     */
    private function resolveVisibleIncident(int $incidentId): Incident
    {
        return Incident::query()
            ->visibleTo(Auth::user())
            ->with([
                'reporter:id,name',
                'assignedTo:id,name',
                'resolvedBy:id,name',
                'guardRelation:id,name,employee_id',
                'client:id,name',
                'clientSite:id,name,client_id',
                'comments' => fn ($query) => $query->with('user:id,name')->latest(),
            ])
            ->findOrFail($incidentId);
    }

    /**
     * Evidence for an incident, keyed by stage with every stage always present
     * so the detail page never has to guard against a missing key.
     *
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function mediaByStage(Incident $incident): array
    {
        $grouped = $this->mediaService->forIncident($incident);

        $byStage = [];

        foreach (IncidentMedia::STAGES as $stage) {
            $byStage[$stage] = $grouped->get($stage, collect())->values()->all();
        }

        return $byStage;
    }

    /*
    |--------------------------------------------------------------------------
    | Media, notification and picker payloads
    |--------------------------------------------------------------------------
    */

    /**
     * Persist any files uploaded alongside a log / escalate / resolve action.
     */
    private function storeUploadedMedia(Request $request, Incident $incident, string $stage): void
    {
        $files = $this->uploadedFiles($request);

        if ($files === []) {
            return;
        }

        $this->mediaService->store(
            $incident,
            $files,
            $stage,
            (int) Auth::id(),
            (array) $request->input('media_captions', [])
        );
    }

    /**
     * Normalise the "media" input, which is an array for multi-upload but a
     * single UploadedFile when the client sends one file.
     *
     * @return array<int, UploadedFile>
     */
    private function uploadedFiles(Request $request): array
    {
        $files = $request->file('media', []);

        if ($files instanceof UploadedFile) {
            $files = [$files];
        }

        if (! is_array($files)) {
            return [];
        }

        return array_values(array_filter(
            $files,
            static fn ($file): bool => $file instanceof UploadedFile
        ));
    }

    /**
     * Tell the Control Room an incident was escalated.
     *
     * Notification failures must never fail the escalation itself, so this is
     * wrapped and logged rather than allowed to bubble - the same pattern
     * CheckpointScanController uses for its scan notification.
     */
    private function notifyEscalation(Incident $incident): void
    {
        try {
            // Deliberately whereHas() rather than User::role([...]): Spatie's
            // role() scope throws RoleDoesNotExist when any named role row is
            // missing, which would silently kill the escalation alert on a
            // deployment that has not seeded every role yet.
            $recipients = User::query()
                ->whereHas('roles', fn ($query) => $query->whereIn('name', self::ESCALATION_NOTIFY_ROLES))
                ->get();

            if ($recipients->isEmpty()) {
                return;
            }

            Notification::send($recipients, new GenericDbNotification([
                'title' => 'Incident escalated',
                'message' => sprintf(
                    '%s escalated "%s" to level %d',
                    Auth::user()?->name ?? 'A supervisor',
                    $incident->title,
                    (int) $incident->escalation_level
                ),
                'url' => route('control-room.incidents.show', $incident->id),
            ]));
        } catch (\Throwable $e) {
            Log::warning('Supervisor incident escalation notification failed', [
                'incident_id' => $incident->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * The taxonomy and media limits the pages render from, sourced from
     * config/incidents.php so the dropdowns and the uploader match the server.
     *
     * @return array<string, mixed>
     */
    private function taxonomy(): array
    {
        // `config('incidents')` already carries the value arrays (`types`,
        // `severities`, `statuses`) beside their `*_labels` maps, which is the
        // shape `IncidentTaxonomyMeta` and lib/incidentTaxonomy.ts consume -
        // and the exact shape the Control Room hands its own incident pages.
        // The earlier label-map-only payload rendered every supervisor
        // dropdown empty. `stages` is the one addition the detail page needs.
        return array_merge(config('incidents'), [
            'stages' => IncidentMedia::STAGES,
        ]);
    }
}
