<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\Guards\Checkpoint;
use App\Models\Guards\CheckpointScan;
use App\Models\Guards\ClientSite;
use App\Models\User;
use App\Services\GuardScopingService;
use App\Services\SiteScanLockService;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaPage;

/**
 * The supervisor patrol surface (read + launch only).
 *
 * Supervisor Improvement Plan, Phase 4.1. Scanning is a platform capability:
 * this controller never records a scan and never talks to the scanner pipeline.
 * Submitting a scan stays on `POST /scan/checkpoint`
 * (Guards\CheckpointScanController::scan), which owns GPS verification, the
 * GPS-mismatch incident, the site lock and the scan tagging job. The supervisor
 * page only reads what that pipeline already wrote, and launches the shared
 * scanner modal at it.
 *
 * Scoping rule, identical to the incident and shift surfaces: the site list is
 * `GuardScopingService::getManagedSiteIds()`. A site outside it is a 404, never
 * a 403, so the endpoints cannot be used to probe for other supervisors' sites.
 * The scan history is narrower still - the caller's own scans only
 * (`checkpoint_scans.supervisor_id = auth id`).
 */
class PatrolController extends Controller
{
    private const PER_PAGE = 20;

    /**
     * How many scans the patrol dashboard shows under the site cards.
     */
    private const RECENT_SCAN_LIMIT = 10;

    /**
     * @var array<int, string>
     */
    private const HISTORY_VERIFICATION_FILTERS = ['verified', 'unverified'];

    public function __construct(
        private readonly GuardScopingService $scopingService,
        private readonly SiteScanLockService $scanLockService,
    ) {}

    /**
     * Every managed site with its active checkpoints, the last scan time per
     * checkpoint, today's scan count, and the caller's current site lock.
     *
     * The per-checkpoint figures come from two grouped queries over the whole
     * checkpoint set, never from a lookup inside the loop.
     */
    public function index(): InertiaPage
    {
        $user = Auth::user();

        $sites = $this->managedSiteQuery($user)
            ->with([
                'client:id,name',
                'checkpoints' => fn ($query) => $query
                    ->where('is_active', true)
                    ->orderBy('name'),
            ])
            ->orderBy('name')
            ->get();

        $checkpointIds = $sites
            ->flatMap(static fn (ClientSite $site): Collection => $site->checkpoints->pluck('id'))
            ->map(static fn ($id): int => (int) $id)
            ->values()
            ->all();

        $lastScanAt = $this->lastScanAtByCheckpoint($checkpointIds);
        $scansToday = $this->scansTodayByCheckpoint($checkpointIds);

        return Inertia::render('Supervisor/Patrols/Index', [
            'sites' => $this->sitePayload($sites, $lastScanAt, $scansToday),
            'stats' => $this->indexStats($sites, $checkpointIds, $lastScanAt, $scansToday),
            'recentScans' => $this->recentScans($checkpointIds),
            'scanLock' => $this->scanLockService->getActiveLock((int) $user->id),
            'scanMeta' => $this->scanMeta(),
            'roleType' => $this->scopingService->getRoleType($user),
            'isSergeant' => $this->scopingService->isSergeant($user),
        ]);
    }

    /**
     * One managed site: its checkpoints plus its full scan history, including
     * which user scanned and whether the location was verified.
     */
    public function site(int $site): InertiaPage
    {
        $user = Auth::user();

        $model = $this->managedSiteQuery($user)
            ->with('client:id,name')
            ->findOrFail($site);

        $checkpointIds = Checkpoint::query()
            ->where('client_site_id', $model->id)
            ->pluck('id')
            ->map(static fn ($id): int => (int) $id)
            ->all();

        $checkpoints = Checkpoint::query()
            ->where('client_site_id', $model->id)
            ->orderBy('name')
            ->get();

        $lastScanAt = $this->lastScanAtByCheckpoint($checkpointIds);
        $scansToday = $this->scansTodayByCheckpoint($checkpointIds);

        return Inertia::render('Supervisor/Patrols/Site', [
            'site' => [
                'id' => $model->id,
                'name' => $model->name,
                'address' => $model->address,
                'client' => $model->client?->name,
                'latitude' => $model->latitude !== null ? (float) $model->latitude : null,
                'longitude' => $model->longitude !== null ? (float) $model->longitude : null,
            ],
            'checkpoints' => $checkpoints
                ->map(function (Checkpoint $checkpoint) use ($lastScanAt, $scansToday): array {
                    $last = $lastScanAt[(int) $checkpoint->id] ?? null;

                    return [
                        'id' => $checkpoint->id,
                        'name' => $checkpoint->name,
                        'code' => $checkpoint->code,
                        'type' => $checkpoint->type,
                        'description' => $checkpoint->description,
                        'is_active' => (bool) $checkpoint->is_active,
                        'requires_photo' => (bool) $checkpoint->requires_photo,
                        'scan_radius_meters' => (int) $checkpoint->scan_radius_meters,
                        'latitude' => $checkpoint->latitude !== null ? (float) $checkpoint->latitude : null,
                        'longitude' => $checkpoint->longitude !== null ? (float) $checkpoint->longitude : null,
                        'last_scanned_at' => $last,
                        'scans_today' => (int) ($scansToday[(int) $checkpoint->id] ?? 0),
                        'is_scanned_today' => $last !== null && Carbon::parse($last)->isToday(),
                    ];
                })
                ->values()
                ->all(),
            'stats' => [
                'checkpoints' => $checkpoints->count(),
                'active_checkpoints' => $checkpoints->where('is_active', true)->count(),
                'scanned_today' => count(array_filter(
                    $checkpointIds,
                    static fn (int $id): bool => isset($scansToday[$id]) && $scansToday[$id] > 0
                )),
                'scans_today' => array_sum($scansToday),
            ],
            'scans' => $this->scanQuery($checkpointIds)
                ->paginate(self::PER_PAGE)
                ->withQueryString()
                ->through(fn (CheckpointScan $scan): array => $this->scanRow($scan)),
            'scanLock' => $this->scanLockService->getActiveLock((int) $user->id),
            'scanMeta' => $this->scanMeta(),
        ]);
    }

    /**
     * The caller's own scan history, filterable by date, site, checkpoint and
     * whether the location was verified.
     */
    public function history(Request $request): InertiaPage
    {
        $user = Auth::user();
        $filters = $this->validatedHistoryFilters($request);

        $scans = $this->ownScanQuery($user, $filters)
            ->with($this->scanRelations())
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(fn (CheckpointScan $scan): array => $this->scanRow($scan));

        return Inertia::render('Supervisor/Patrols/History', [
            'scans' => $scans,
            'stats' => $this->historyStats($user, $filters),
            'filters' => [
                'from' => $filters['from'] ?? null,
                'to' => $filters['to'] ?? null,
                'site' => isset($filters['site']) ? (int) $filters['site'] : null,
                'checkpoint' => isset($filters['checkpoint']) ? (int) $filters['checkpoint'] : null,
                'location_verified' => $filters['location_verified'] ?? null,
            ],
            'sites' => $this->scannedSites($user),
            'checkpoints' => $this->scannedCheckpoints($user),
            'verificationOptions' => self::HISTORY_VERIFICATION_FILTERS,
            'scanMeta' => $this->scanMeta(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Scoping and querying
    |--------------------------------------------------------------------------
    */

    /**
     * The one scoped site query every read shares: only the caller's managed
     * sites. An empty managed list yields no rows, never every row.
     */
    private function managedSiteQuery(User $user): Builder
    {
        return ClientSite::query()
            ->whereIn('id', $this->scopingService->getManagedSiteIds($user));
    }

    /**
     * Base scan query with the relations the row payload reads eagerly loaded,
     * so the site and history lists never trigger a query per row.
     */
    private function scanBaseQuery(): Builder
    {
        return CheckpointScan::query()->with($this->scanRelations());
    }

    /**
     * The relations every scan row reads. Held in one place so a row never
     * triggers a query of its own.
     *
     * @return array<int, string>
     */
    private function scanRelations(): array
    {
        return [
            'supervisor:id,name',
            'checkpoint:id,client_site_id,name,code',
            'checkpoint.clientSite:id,name,client_id',
            'checkpoint.clientSite.client:id,name',
        ];
    }

    /**
     * Scans recorded on a set of checkpoints. An empty set produces no rows,
     * because whereIn on nothing compiles to a false predicate.
     *
     * @param  array<int, int>  $checkpointIds
     */
    private function scanQuery(array $checkpointIds): Builder
    {
        return $this->scanBaseQuery()->whereIn('checkpoint_id', $checkpointIds);
    }

    /**
     * The caller's own scans, filtered. Narrower than the site view on purpose:
     * this is the "what have I done" history, not the site's history.
     *
     * @param  array<string, mixed>  $filters
     */
    private function ownScanQuery(User $user, array $filters): Builder
    {
        return CheckpointScan::query()
            ->where('checkpoint_scans.supervisor_id', $user->id)
            ->when(
                ! empty($filters['from']),
                fn (Builder $query) => $query->whereDate('scanned_at', '>=', $filters['from'])
            )
            ->when(
                ! empty($filters['to']),
                fn (Builder $query) => $query->whereDate('scanned_at', '<=', $filters['to'])
            )
            ->when(
                ! empty($filters['site']),
                fn (Builder $query) => $query->whereHas(
                    'checkpoint',
                    fn (Builder $checkpoint) => $checkpoint->where('client_site_id', (int) $filters['site'])
                )
            )
            ->when(
                ! empty($filters['checkpoint']),
                fn (Builder $query) => $query->where('checkpoint_id', (int) $filters['checkpoint'])
            )
            ->when(
                ! empty($filters['location_verified']),
                fn (Builder $query) => $query->where(
                    'location_verified',
                    $filters['location_verified'] === 'verified'
                )
            )
            ->orderByDesc('scanned_at');
    }

    /**
     * Validate the history filters, so a bad value can never reach the query.
     *
     * @return array<string, mixed>
     */
    private function validatedHistoryFilters(Request $request): array
    {
        return $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'site' => ['nullable', 'integer'],
            'checkpoint' => ['nullable', 'integer'],
            'location_verified' => ['nullable', Rule::in(self::HISTORY_VERIFICATION_FILTERS)],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Grouped lookups (no per-checkpoint queries)
    |--------------------------------------------------------------------------
    */

    /**
     * The most recent scan time per checkpoint, in one grouped query.
     *
     * @param  array<int, int>  $checkpointIds
     * @return array<int, string>  checkpoint id => ISO 8601 timestamp
     */
    private function lastScanAtByCheckpoint(array $checkpointIds): array
    {
        if ($checkpointIds === []) {
            return [];
        }

        return CheckpointScan::query()
            ->whereIn('checkpoint_id', $checkpointIds)
            ->selectRaw('checkpoint_id, MAX(scanned_at) as last_scanned_at')
            ->groupBy('checkpoint_id')
            ->get()
            ->mapWithKeys(fn (CheckpointScan $row): array => [
                (int) $row->checkpoint_id => Carbon::parse($row->last_scanned_at)->toIso8601String(),
            ])
            ->all();
    }

    /**
     * Today's scan count per checkpoint, in one grouped query.
     *
     * @param  array<int, int>  $checkpointIds
     * @return array<int, int>  checkpoint id => scans today
     */
    private function scansTodayByCheckpoint(array $checkpointIds): array
    {
        if ($checkpointIds === []) {
            return [];
        }

        return CheckpointScan::query()
            ->whereIn('checkpoint_id', $checkpointIds)
            ->whereDate('scanned_at', Carbon::today())
            ->selectRaw('checkpoint_id, COUNT(*) as scans_today')
            ->groupBy('checkpoint_id')
            ->get()
            ->mapWithKeys(fn (CheckpointScan $row): array => [
                (int) $row->checkpoint_id => (int) $row->scans_today,
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Payload builders
    |--------------------------------------------------------------------------
    */

    /**
     * The site cards: each managed site with its active checkpoints and their
     * scan state.
     *
     * @param  Collection<int, ClientSite>  $sites
     * @param  array<int, string>  $lastScanAt
     * @param  array<int, int>  $scansToday
     * @return array<int, array<string, mixed>>
     */
    private function sitePayload(Collection $sites, array $lastScanAt, array $scansToday): array
    {
        return $sites
            ->map(function (ClientSite $site) use ($lastScanAt, $scansToday): array {
                $lastScannedAt = null;
                $scannedToday = 0;
                $checkpointRows = [];

                foreach ($site->checkpoints as $checkpoint) {
                    $checkpointId = (int) $checkpoint->id;
                    $last = $lastScanAt[$checkpointId] ?? null;
                    $today = (int) ($scansToday[$checkpointId] ?? 0);

                    if ($last !== null && ($lastScannedAt === null || $last > $lastScannedAt)) {
                        $lastScannedAt = $last;
                    }

                    if ($today > 0) {
                        $scannedToday++;
                    }

                    $checkpointRows[] = [
                        'id' => $checkpointId,
                        'name' => $checkpoint->name,
                        'code' => $checkpoint->code,
                        'type' => $checkpoint->type,
                        'requires_photo' => (bool) $checkpoint->requires_photo,
                        'scan_radius_meters' => (int) $checkpoint->scan_radius_meters,
                        'last_scanned_at' => $last,
                        'scans_today' => $today,
                        'is_scanned_today' => $today > 0,
                    ];
                }

                return [
                    'id' => $site->id,
                    'name' => $site->name,
                    'address' => $site->address,
                    'client' => $site->client?->name,
                    'checkpoints' => $checkpointRows,
                    'checkpoint_count' => count($checkpointRows),
                    'scanned_today' => $scannedToday,
                    'last_scanned_at' => $lastScannedAt,
                ];
            })
            ->values()
            ->all();
    }

    /**
     * Dashboard counters, all derived from the grouped lookups already taken.
     *
     * @param  Collection<int, ClientSite>  $sites
     * @param  array<int, int>  $checkpointIds
     * @param  array<int, string>  $lastScanAt
     * @param  array<int, int>  $scansToday
     * @return array<string, int>
     */
    private function indexStats(
        Collection $sites,
        array $checkpointIds,
        array $lastScanAt,
        array $scansToday
    ): array {
        $total = count($checkpointIds);
        $scannedToday = count(array_filter(
            $checkpointIds,
            static fn (int $id): bool => ($scansToday[$id] ?? 0) > 0
        ));
        $neverScanned = count(array_filter(
            $checkpointIds,
            static fn (int $id): bool => ! isset($lastScanAt[$id])
        ));

        return [
            'sites' => $sites->count(),
            'checkpoints' => $total,
            'scanned_today' => $scannedToday,
            'not_scanned_today' => $total - $scannedToday,
            'scans_today' => array_sum($scansToday),
            'never_scanned' => $neverScanned,
        ];
    }

    /**
     * Today's own scans, for the history stat tiles, in one aggregate query.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, int>
     */
    private function historyStats(User $user, array $filters): array
    {
        $todayStart = Carbon::today()->startOfDay();
        $todayEnd = $todayStart->copy()->addDay();

        $row = $this->ownScanQuery($user, $filters)
            ->selectRaw("
                COUNT(*) as total_count,
                SUM(CASE WHEN location_verified = 1 THEN 1 ELSE 0 END) as verified_count,
                SUM(CASE WHEN location_verified = 0 THEN 1 ELSE 0 END) as unverified_count,
                SUM(CASE WHEN scanned_at >= ? AND scanned_at < ? THEN 1 ELSE 0 END) as today_count
            ", [$todayStart->toDateTimeString(), $todayEnd->toDateTimeString()])
            ->first();

        return [
            'total' => (int) ($row->total_count ?? 0),
            'verified' => (int) ($row->verified_count ?? 0),
            'unverified' => (int) ($row->unverified_count ?? 0),
            'today' => (int) ($row->today_count ?? 0),
        ];
    }

    /**
     * The most recent scans across the managed sites, for the dashboard list.
     *
     * @param  array<int, int>  $checkpointIds
     * @return array<int, array<string, mixed>>
     */
    private function recentScans(array $checkpointIds): array
    {
        if ($checkpointIds === []) {
            return [];
        }

        return $this->scanQuery($checkpointIds)
            ->orderByDesc('scanned_at')
            ->limit(self::RECENT_SCAN_LIMIT)
            ->get()
            ->map(fn (CheckpointScan $scan): array => $this->scanRow($scan))
            ->all();
    }

    /**
     * One scan, shaped for the lists.
     *
     * @return array<string, mixed>
     */
    private function scanRow(CheckpointScan $scan): array
    {
        $checkpoint = $scan->checkpoint;
        $site = $checkpoint?->clientSite;

        return [
            'id' => $scan->id,
            'checkpoint' => $checkpoint ? [
                'id' => $checkpoint->id,
                'name' => $checkpoint->name,
                'code' => $checkpoint->code,
            ] : null,
            'site' => $site ? [
                'id' => $site->id,
                'name' => $site->name,
                'client' => $site->client?->name,
            ] : null,
            'scanned_by' => $scan->supervisor?->name,
            'scanned_at' => $scan->scanned_at?->toIso8601String(),
            'location_verified' => (bool) $scan->location_verified,
            'latitude' => $scan->latitude !== null ? (float) $scan->latitude : null,
            'longitude' => $scan->longitude !== null ? (float) $scan->longitude : null,
            'notes' => $scan->notes,
        ];
    }

    /**
     * The sites the caller has actually scanned, so every history filter option
     * is one that can return a row.
     *
     * @return array<int, array<string, mixed>>
     */
    private function scannedSites(User $user): array
    {
        $siteIds = CheckpointScan::query()
            ->where('supervisor_id', $user->id)
            ->join('checkpoints', 'checkpoints.id', '=', 'checkpoint_scans.checkpoint_id')
            ->distinct()
            ->pluck('checkpoints.client_site_id');

        if ($siteIds->isEmpty()) {
            return [];
        }

        return ClientSite::query()
            ->whereIn('id', $siteIds->all())
            ->with('client:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (ClientSite $site): array => [
                'id' => $site->id,
                'name' => $site->name,
                'client_name' => $site->client?->name,
                'label' => trim(($site->client?->name ? $site->client->name . ' - ' : '') . $site->name),
            ])
            ->all();
    }

    /**
     * The checkpoints the caller has actually scanned.
     *
     * @return array<int, array<string, mixed>>
     */
    private function scannedCheckpoints(User $user): array
    {
        $checkpointIds = CheckpointScan::query()
            ->where('supervisor_id', $user->id)
            ->distinct()
            ->pluck('checkpoint_id');

        if ($checkpointIds->isEmpty()) {
            return [];
        }

        return Checkpoint::query()
            ->whereIn('id', $checkpointIds->all())
            ->with('clientSite:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (Checkpoint $checkpoint): array => [
                'id' => $checkpoint->id,
                'name' => $checkpoint->name,
                'code' => $checkpoint->code,
                'site_id' => $checkpoint->client_site_id,
                'site_name' => $checkpoint->clientSite?->name,
                'label' => trim($checkpoint->name . ($checkpoint->clientSite?->name ? ' - ' . $checkpoint->clientSite->name : '')),
            ])
            ->all();
    }

    /**
     * Everything the scan launcher needs, read from the shared scanner config so
     * the supervisor page cannot disagree with the platform pipeline.
     *
     * @return array<string, mixed>
     */
    private function scanMeta(): array
    {
        $scannerSettings = \App\Models\Setting::getOperationalSettings()['scanner'];

        return [
            'require_gps' => $scannerSettings['require_gps'],
            'checkpoint_radius_meters' => $scannerSettings['checkpoint_radius_meters'],
            'lock_minutes' => $scannerSettings['lock_minutes'],
            'scan_url' => route('scan.checkpoint'),
            'clear_url' => route('scan.clear'),
        ];
    }
}
