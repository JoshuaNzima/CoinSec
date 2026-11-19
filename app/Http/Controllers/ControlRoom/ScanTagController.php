<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Http\Requests\ScanTagFilterRequest;
use App\Http\Resources\ScanTagDetailResource;
use App\Http\Resources\ScanTagResource;
use App\Models\Client;
use App\Models\Guards\ClientSite;
use App\Models\ScanTag;
use App\Models\User;
use App\Models\Zone;
use App\Services\ScanTagQueryService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * The control-room scan surfaces: a live grouped view, a date-driven history,
 * a single-site timeline, a JSON detail for the drawer, a JSON summary for
 * polling, and a filtered CSV export.
 *
 * Every query is built by ScanTagQueryService, so the four read surfaces
 * cannot drift apart and the zone-scoping guard is applied everywhere at once.
 */
class ScanTagController extends Controller
{
    public function __construct(private readonly ScanTagQueryService $scans)
    {
    }

    /**
     * The live, grouped-by-site overview. `?tab=history` delegates rather than
     * duplicating the history props, so both URLs a bookmark can hold work.
     */
    public function index(ScanTagFilterRequest $request): Response
    {
        if ($request->input('tab') === 'history') {
            return $this->history($request);
        }

        $viewer = $request->user();
        $filters = $this->filters($request);
        $mode = $request->input('mode', 'grouped');

        $wantsScanList = in_array($mode, ['flat', 'map'], true);

        return Inertia::render('ControlRoom/ScanTags', [
            'tab' => 'live',
            'mode' => $wantsScanList ? $mode : 'grouped',
            // Grouped mode carries site headers only; a group's scans load on
            // expand, so one page of groups is never one query per group.
            'groups' => $wantsScanList ? null : $this->scans->siteGroups($filters, $viewer),
            'tags' => $wantsScanList ? $this->scanPaginator($this->scans->history($filters, $viewer)) : null,
            'summary' => $this->summaryProp($filters, $viewer),
            'filterOptions' => $this->filterOptions($viewer),
            'filters' => $filters,
            'period' => $this->periodProp($filters),
            'viewerCan' => ['view_all_zones' => $this->scans->canViewAllZones($viewer)],
        ]);
    }

    /**
     * Everything older than the live view - all-time by default, or whatever
     * range the operator picks. Answers JSON when the site-group cards ask for
     * one site's next page.
     */
    public function history(ScanTagFilterRequest $request): Response|\Illuminate\Http\JsonResponse
    {
        $viewer = $request->user();
        $filters = $this->filters($request);
        $paginator = $this->scans->history($filters, $viewer);

        if ($request->wantsJson()) {
            return response()->json([
                'tags' => ScanTagResource::collection($paginator->items())->resolve($request),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                ],
            ]);
        }

        // History is grouped or flat on the same terms as the live view - the
        // tab chooses the period, not the presentation.
        $mode = $request->input('mode', 'grouped');
        $wantsScanList = in_array($mode, ['flat', 'map'], true);

        return Inertia::render('ControlRoom/ScanTags', [
            'tab' => 'history',
            'mode' => $wantsScanList ? $mode : 'grouped',
            'groups' => $wantsScanList ? null : $this->scans->siteGroups($filters, $viewer),
            'tags' => $wantsScanList ? $this->scanPaginator($paginator) : null,
            'summary' => $this->summaryProp($filters, $viewer),
            'filterOptions' => $this->filterOptions($viewer),
            'filters' => $filters,
            'period' => $this->periodProp($filters),
            'viewerCan' => ['view_all_zones' => $this->scans->canViewAllZones($viewer)],
        ]);
    }

    /**
     * One site's timeline. A zone commander asking for another zone's site is
     * refused outright rather than shown an empty page.
     */
    public function site(ScanTagFilterRequest $request, int $site): Response
    {
        $viewer = $request->user();
        $clientSite = ClientSite::withTrashed()->with(['client', 'zone'])->find($site);

        abort_if($clientSite === null, 404);
        abort_unless($this->scans->canViewSite($viewer, $clientSite->id), 403);

        // The timeline is a history surface: it opens on the site's whole
        // record rather than hiding everything older than the live window.
        $filters = $this->filters($request, $clientSite->id, 'history');

        return Inertia::render('ControlRoom/ScanTagSite', [
            'site' => [
                'id' => $clientSite->id,
                'name' => $clientSite->name,
                'address' => $clientSite->address,
                'client_name' => $clientSite->client?->name,
                'zone_name' => $clientSite->zone?->name,
                'latitude' => $clientSite->latitude !== null ? (float) $clientSite->latitude : null,
                'longitude' => $clientSite->longitude !== null ? (float) $clientSite->longitude : null,
                'checkpoint_count' => $clientSite->checkpoints()->count(),
            ],
            'summary' => $this->scans->siteSummary($clientSite->id, $filters, $viewer),
            'scans' => $this->scanPaginator($this->scans->history($filters, $viewer)),
            'filterOptions' => $this->filterOptions($viewer),
            'filters' => $filters,
            'period' => $this->periodProp($filters),
            'viewerCan' => ['view_all_zones' => $this->scans->canViewAllZones($viewer)],
        ]);
    }

    /**
     * JSON detail for the side drawer. Zone-scoped viewers are refused for a
     * scan outside their zone rather than shown an empty drawer.
     */
    public function show(ScanTagFilterRequest $request, ScanTag $scanTag): JsonResponse
    {
        abort_unless($this->scans->canViewScan($request->user(), $scanTag), 403);

        $scanTag->load([
            'checkpointScan.checkpoint.clientSite.client',
            'checkpointScan.supervisor',
            'checkpoint',
            'clientSite.client',
            'client',
            'zone',
            'scanner',
        ]);

        // Resolved rather than returned as a resource: Laravel wraps a
        // resource in `data` by default, and the dashboard's own
        // `getQrScanDetail` answers at the top level. The drawer must read the
        // same keys either way, so this payload is emitted unwrapped.
        return response()->json((new ScanTagDetailResource($scanTag))->resolve($request));
    }

    /**
     * JSON refresh for the live tab: the group headers and the counts, without
     * the scan rows the groups fetch on expand.
     */
    public function summary(ScanTagFilterRequest $request): JsonResponse
    {
        $viewer = $request->user();
        $filters = $this->filters($request);
        $groups = $this->scans->siteGroups($filters, $viewer);

        return response()->json([
            'summary' => $this->summaryProp($filters, $viewer),
            'groups' => $groups->items(),
            'groups_meta' => [
                'current_page' => $groups->currentPage(),
                'last_page' => $groups->lastPage(),
                'per_page' => $groups->perPage(),
                'total' => $groups->total(),
            ],
            'period' => $this->periodProp($filters),
        ]);
    }

    /**
     * Streamed CSV of the currently filtered history. The rows are written to
     * the response as they are read, so the full set is never hydrated and the
     * export cannot exhaust memory; it is capped by the service.
     */
    public function export(ScanTagFilterRequest $request): StreamedResponse
    {
        $viewer = $request->user();
        $filters = $this->filters($request);

        $query = $this->scans->baseQuery($filters, $viewer)
            ->with(['checkpoint', 'scanner', 'clientSite.client', 'zone'])
            ->orderByDesc('scanned_at')
            ->orderByDesc('id');

        $filename = 'scan-tags-' . Carbon::now()->format('Y-m-d_His') . '.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');

            // A BOM, so Excel opens the UTF-8 site names correctly.
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Scanned At', 'Site', 'Client', 'Zone', 'Checkpoint', 'Scanner',
                'Origin', 'Quality', 'Location Verified', 'Latitude', 'Longitude', 'Geohash',
            ]);

            $written = 0;

            $query->chunk(500, function ($rows) use ($handle, &$written) {
                foreach ($rows as $row) {
                    if ($written >= ScanTagQueryService::EXPORT_ROW_LIMIT) {
                        return false;
                    }

                    fputcsv($handle, $this->exportRow($row));
                    $written++;
                }

                return true;
            });

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /*
    |--------------------------------------------------------------------------
    | Props
    |--------------------------------------------------------------------------
    */

    /**
     * The filter set every action reads, round-tripped to the UI so a view can
     * re-render its own selections.
     *
     * The period default follows the tab: the Live tab opens on a rolling 24
     * hours because that is what it is for, while History and the site timeline
     * open on everything, since a history surface that defaulted to one day
     * would hide the very scans it exists to reach. An explicit `preset` in the
     * URL always wins over the default.
     *
     * @return array<string, mixed>
     */
    private function filters(Request $request, ?int $siteOverride = null, string $tabDefault = 'live'): array
    {
        $tab = $request->input('tab', $tabDefault);

        return [
            'tab' => $tab,
            'mode' => $request->input('mode', 'grouped'),
            'preset' => $request->input(
                'preset',
                $tab === 'history' ? ScanTagQueryService::HISTORY_PRESET : ScanTagQueryService::LIVE_PRESET
            ),
            'from' => $request->input('from'),
            'to' => $request->input('to'),
            'site' => $siteOverride ?? $request->input('site'),
            'client' => $request->input('client'),
            'zone' => $request->input('zone'),
            'supervisor' => $request->input('supervisor'),
            'origin' => $request->input('origin'),
            'quality' => $request->input('quality'),
            'q' => $request->input('q'),
        ];
    }

    /**
     * A scan page carries the resource shape, not the model, so the frontend
     * never reaches into `tags.*` for anything it groups or filters on.
     *
     * Returned as a plain array rather than as a resource collection: a
     * collection serialises as `{data, links, meta}`, while the site-group
     * paginator serialises with its paging keys at the top level. Two
     * different paginator shapes on one page is a trap for the components that
     * read them, so both are flattened to the same `data` + paging keys here.
     *
     * @return array<string, mixed>
     */
    private function scanPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data' => ScanTagResource::collection($paginator->items())->resolve(),
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    private function summaryProp(array $filters, ?User $viewer): array
    {
        return $this->scans->summary($filters, $viewer);
    }

    /**
     * The resolved period, as the UI needs it to re-render the preset picker.
     *
     * @param  array<string, mixed>  $filters
     * @return array{preset: string, from: string|null, to: string|null}
     */
    private function periodProp(array $filters): array
    {
        $period = $this->scans->resolvePeriod(
            $filters['preset'] ?? null,
            $filters['from'] ?? null,
            $filters['to'] ?? null
        );

        return [
            'preset' => $period['preset'],
            'from' => $period['from']?->toDateString(),
            'to' => $period['to']?->toDateString(),
        ];
    }

    /**
     * Real option lists, scoped to the viewer - never derived from the page of
     * rows on screen. That page-derived list is the defect this replaces: a
     * site only became selectable after one of its scans happened to appear.
     *
     * @return array<string, mixed>
     */
    private function filterOptions(?User $viewer): array
    {
        $zoneId = $this->scans->viewerZoneId($viewer);

        $sites = ClientSite::query()
            ->when($zoneId !== null && $zoneId >= 0, fn ($query) => $query->where('zone_id', $zoneId))
            ->when($zoneId !== null && $zoneId < 0, fn ($query) => $query->whereRaw('1 = 0'))
            ->with(['client', 'zone'])
            ->orderBy('name')
            ->get();

        $clients = Client::query()->orderBy('name')->get();

        $zones = Zone::query()->orderBy('name')->get();

        $supervisors = User::query()
            ->role(['supervisor', 'sergeant'])
            ->orderBy('name')
            ->get();

        return [
            'sites' => $sites->map(fn (ClientSite $site) => [
                'id' => $site->id,
                'label' => $site->name,
                'client_name' => $site->client?->name,
                'zone_name' => $site->zone?->name,
            ])->values()->all(),
            'clients' => $clients->map(fn (Client $client) => [
                'id' => $client->id,
                'label' => $client->name,
            ])->values()->all(),
            'zones' => $zones->map(fn (Zone $zone) => [
                'id' => $zone->id,
                'label' => $zone->name,
            ])->values()->all(),
            'supervisors' => $supervisors->map(fn (User $user) => [
                'id' => $user->id,
                'label' => $user->name,
            ])->values()->all(),
        ];
    }

    /**
     * One CSV row. Column-first, payload-second, so a row written before the
     * grouping columns existed still exports its site, client and quality.
     *
     * @return array<int, mixed>
     */
    private function exportRow(ScanTag $row): array
    {
        return [
            $row->display_scanned_at?->toIso8601String(),
            $row->display_site_name,
            $row->display_client_name,
            $row->zone?->name,
            $row->checkpoint?->name ?? $row->payload('checkpoint_name'),
            $row->scanner?->name ?? $row->payload('supervisor_name'),
            $row->scan_origin ?? ScanTag::ORIGIN_CHECKPOINT,
            $row->display_location_quality,
            $row->location_verified ? 'yes' : 'no',
            $row->latitude,
            $row->longitude,
            $row->payload('geohash'),
        ];
    }
}
