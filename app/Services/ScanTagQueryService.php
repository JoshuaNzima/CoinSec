<?php

namespace App\Services;

use App\Models\ClientSite;
use App\Models\ScanTag;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * The one place that turns a filter set into a ScanTag query.
 *
 * The grouped view, the history view, the single-site timeline and the CSV
 * export all build their query here, so they cannot drift apart - and so the
 * zone-scoping guard lives in exactly one place rather than at each call site.
 */
class ScanTagQueryService
{
    /** Rows per page for scan lists (history, flat view, site timeline). */
    public const PER_PAGE = 25;

    /** Sites per page in the grouped view. */
    public const SITES_PER_PAGE = 25;

    /** The page key the group paginator uses, independent of `page`. */
    public const SITE_PAGE_KEY = 'site_page';

    /** Hard ceiling on a CSV export, so it can never exhaust memory. */
    public const EXPORT_ROW_LIMIT = 10000;

    /** The presets `resolvePeriod()` understands. */
    public const PRESETS = ['today', 'yesterday', 'last_24_hours', 'last_7_days', 'last_30_days', 'this_month', 'custom', 'all'];

    /** The window the Live tab opens on when no preset is given. */
    public const LIVE_PRESET = 'last_24_hours';

    /** The window the History tab opens on when no preset is given. */
    public const HISTORY_PRESET = 'all';

    /** The relations a scan row needs to render without a further query. */
    private const ROW_RELATIONS = ['checkpoint', 'scanner', 'clientSite.client', 'zone'];

    /*
    |--------------------------------------------------------------------------
    | Query building
    |--------------------------------------------------------------------------
    */

    /**
     * Every filter, the period window and the viewer's zone scope applied.
     */
    public function baseQuery(array $filters, ?User $viewer = null): Builder
    {
        $query = $this->filteredQuery($filters, $viewer);

        $period = $this->resolvePeriod(
            $filters['preset'] ?? null,
            $filters['from'] ?? null,
            $filters['to'] ?? null
        );

        if ($period['from'] || $period['to']) {
            $query->inPeriod($period['from'], $period['to']);
        }

        return $query;
    }

    /**
     * The same filters minus the period, for summaries that count several
     * windows at once (today / week / month) from one scoped base.
     */
    public function filteredQuery(array $filters, ?User $viewer = null): Builder
    {
        $query = ScanTag::query()->with(self::ROW_RELATIONS);

        $this->applyZoneScope($query, $viewer);
        $this->applyFilters($query, $filters);

        return $query;
    }

    /**
     * Site groups for the grouped view: one row per site that actually has
     * scans in the period, most recently active site first.
     */
    public function siteGroups(array $filters, ?User $viewer = null, int $perPage = self::SITES_PER_PAGE): LengthAwarePaginator
    {
        $qualitySelects = [];
        $bindings = [];

        foreach (ScanTag::QUALITIES as $quality) {
            $qualitySelects[] = "sum(case when location_quality = ? then 1 else 0 end) as {$quality}_count";
            $bindings[] = $quality;
        }

        $paginator = $this->baseQuery($filters, $viewer)
            // A row with no site cannot be grouped into one, so it is left to
            // the flat and history views rather than becoming an empty group.
            ->whereNotNull('client_site_id')
            ->selectRaw(
                'client_site_id, count(*) as scan_count, max(scanned_at) as last_scan_at, '
                    . implode(', ', $qualitySelects),
                $bindings
            )
            ->groupBy('client_site_id')
            ->orderByDesc('last_scan_at')
            ->paginate($perPage, ['*'], self::SITE_PAGE_KEY);

        $sites = $this->siteNames($paginator);

        return $paginator->through(fn ($row) => $this->shapeGroup($row, $sites));
    }

    /**
     * Chronological history - newest first, 25/page, every filter respected.
     */
    public function history(array $filters, ?User $viewer = null): LengthAwarePaginator
    {
        return $this->baseQuery($filters, $viewer)
            ->orderByDesc('scanned_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /**
     * Per-site period counts and the quality rollup for the site timeline.
     *
     * @return array{today: int, week: int, month: int, total: int, quality: array<string, int>}
     */
    public function siteSummary(int $siteId, array $filters = [], ?User $viewer = null): array
    {
        $base = $this->filteredQuery(array_merge($filters, ['site' => $siteId]), $viewer);

        $now = Carbon::now();

        $quality = [];
        foreach (ScanTag::QUALITIES as $level) {
            $quality[$level] = (clone $base)->locationQuality($level)->count();
        }

        return [
            'today' => (clone $base)->inPeriod($now->copy()->startOfDay(), $now->copy()->endOfDay())->count(),
            'week' => (clone $base)->inPeriod($now->copy()->subDays(6)->startOfDay(), $now->copy()->endOfDay())->count(),
            'month' => (clone $base)->inPeriod($now->copy()->subDays(29)->startOfDay(), $now->copy()->endOfDay())->count(),
            'total' => (clone $base)->count(),
            'quality' => $quality,
        ];
    }

    /**
     * The counts the summary bar renders: the period total, the all-time total
     * for the same filters, today's count, the origin split and the quality
     * rollup. Every figure comes from one scoped base, so they cannot disagree
     * about which rows are in scope.
     *
     * @param  array<string, mixed>  $filters
     * @return array{total: int, today: int, period: int, by_origin: array<string, int>, by_quality: array<string, int>, sites_with_scans: int}
     */
    public function summary(array $filters, ?User $viewer = null): array
    {
        $periodQuery = $this->baseQuery($filters, $viewer);
        $lifetimeQuery = $this->filteredQuery($filters, $viewer);

        $now = Carbon::now();

        $byOrigin = [];
        foreach (ScanTag::ORIGINS as $origin) {
            $byOrigin[$origin] = (clone $periodQuery)->forOrigin($origin)->count();
        }

        $byQuality = [];
        foreach (ScanTag::QUALITIES as $level) {
            $byQuality[$level] = (clone $periodQuery)->locationQuality($level)->count();
        }

        return [
            'total' => (clone $lifetimeQuery)->count(),
            'today' => (clone $lifetimeQuery)
                ->inPeriod($now->copy()->startOfDay(), $now->copy()->endOfDay())
                ->count(),
            'period' => (clone $periodQuery)->count(),
            'by_origin' => $byOrigin,
            'by_quality' => $byQuality,
            'sites_with_scans' => (clone $periodQuery)
                ->whereNotNull('client_site_id')
                ->distinct()
                ->count('client_site_id'),
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Periods
    |--------------------------------------------------------------------------
    */

    /**
     * Map a preset onto concrete bounds in the app timezone (Africa/Blantyre).
     * Filtering is on `scanned_at` - the event, not the row's insert time - so
     * a scan tagged late still falls in the day it happened.
     *
     * @return array{preset: string, from: Carbon|null, to: Carbon|null}
     */
    public function resolvePeriod(?string $preset, ?string $from = null, ?string $to = null): array
    {
        $preset = $preset && in_array($preset, self::PRESETS, true) ? $preset : 'all';
        $now = Carbon::now();

        [$start, $end] = match ($preset) {
            'today' => [$now->copy()->startOfDay(), $now->copy()->endOfDay()],
            'yesterday' => [$now->copy()->subDay()->startOfDay(), $now->copy()->subDay()->endOfDay()],
            // A rolling 24 hours, not "since midnight" - the Live tab tracks
            // what is happening now, so its window has to follow the clock.
            'last_24_hours' => [$now->copy()->subDay(), $now->copy()],
            'last_7_days' => [$now->copy()->subDays(6)->startOfDay(), $now->copy()->endOfDay()],
            'last_30_days' => [$now->copy()->subDays(29)->startOfDay(), $now->copy()->endOfDay()],
            'this_month' => [$now->copy()->startOfMonth(), $now->copy()->endOfMonth()],
            'custom' => [
                $from ? Carbon::parse($from)->startOfDay() : null,
                $to ? Carbon::parse($to)->endOfDay() : null,
            ],
            default => [null, null],
        };

        return ['preset' => $preset, 'from' => $start, 'to' => $end];
    }

    /*
    |--------------------------------------------------------------------------
    | Viewer scope
    |--------------------------------------------------------------------------
    */

    /** True when the viewer may see every zone's scans. */
    public function canViewAllZones(?User $viewer): bool
    {
        return $this->viewerZoneId($viewer) === null;
    }

    /**
     * The zone a viewer is confined to, or null when they are not confined.
     * Negative means "confined, but assigned no zone" - which sees nothing.
     */
    public function viewerZoneId(?User $viewer): ?int
    {
        if (!$viewer || !$viewer->hasRole('zone_commander')) {
            return null;
        }

        return $viewer->zone_id ? (int) $viewer->zone_id : -1;
    }

    /** Whether a specific site is inside the viewer's scope. */
    public function canViewSite(?User $viewer, int $siteId): bool
    {
        $zoneId = $this->viewerZoneId($viewer);

        if ($zoneId === null) {
            return true;
        }

        if ($zoneId < 0) {
            return false;
        }

        return ClientSite::withTrashed()->whereKey($siteId)->where('zone_id', $zoneId)->exists();
    }

    /**
     * Whether one scan is inside the viewer's scope. A legacy row carries no
     * zone of its own, so it falls back to the zone of the site its checkpoint
     * belongs to - the same place `applyZoneScope` reads from.
     */
    public function canViewScan(?User $viewer, ScanTag $scan): bool
    {
        $zoneId = $this->viewerZoneId($viewer);

        if ($zoneId === null) {
            return true;
        }

        if ($zoneId < 0) {
            return false;
        }

        $scanZoneId = $scan->zone_id
            ?? $scan->checkpointScan?->checkpoint?->clientSite?->zone_id;

        return $scanZoneId !== null && (int) $scanZoneId === $zoneId;
    }

    /*
    |--------------------------------------------------------------------------
    | Internals
    |--------------------------------------------------------------------------
    */

    /**
     * A zone commander only ever sees their own zone. An unassigned commander
     * sees nothing, never everything - `where('zone_id', null)` would compile
     * to `is null` and leak every row that carries no zone.
     */
    private function applyZoneScope(Builder $query, ?User $viewer): void
    {
        $zoneId = $this->viewerZoneId($viewer);

        if ($zoneId === null) {
            return;
        }

        if ($zoneId < 0) {
            $query->whereRaw('1 = 0');

            return;
        }

        $query->forZone($zoneId);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function applyFilters(Builder $query, array $filters): void
    {
        if (!empty($filters['site'])) {
            $query->forSite((int) $filters['site']);
        }

        if (!empty($filters['client'])) {
            $query->forClient((int) $filters['client']);
        }

        if (!empty($filters['zone'])) {
            $query->forZone((int) $filters['zone']);
        }

        if (!empty($filters['supervisor'])) {
            $query->forScanner((int) $filters['supervisor']);
        }

        if (!empty($filters['origin'])) {
            $query->forOrigin((string) $filters['origin']);
        }

        if (!empty($filters['quality'])) {
            $query->locationQuality((string) $filters['quality']);
        }

        if (!empty($filters['q'])) {
            $this->applySearch($query, (string) $filters['q']);
        }
    }

    /**
     * Free text over the three things an operator names when hunting a scan:
     * the checkpoint, the site and the person who took it.
     */
    private function applySearch(Builder $query, string $term): void
    {
        $like = '%' . $term . '%';

        $query->where(function (Builder $inner) use ($like) {
            $inner->where('site_name', 'like', $like)
                ->orWhere('client_name', 'like', $like)
                ->orWhereHas('checkpoint', fn (Builder $checkpoint) => $checkpoint->where('name', 'like', $like))
                ->orWhereHas('scanner', fn (Builder $scanner) => $scanner->where('name', 'like', $like));
        });
    }

    /**
     * Resolve site, client and zone names for a page of groups in one query,
     * trashed sites included - a deleted site still has to render its name.
     *
     * @return Collection<int, ClientSite>
     */
    private function siteNames(LengthAwarePaginator $paginator): Collection
    {
        $siteIds = $paginator->pluck('client_site_id')->filter()->unique()->values();

        if ($siteIds->isEmpty()) {
            return collect();
        }

        return ClientSite::withTrashed()
            ->with(['client', 'zone'])
            ->whereIn('id', $siteIds)
            ->get()
            ->keyBy('id');
    }

    /**
     * @param  Collection<int, ClientSite>  $sites
     * @return array<string, mixed>
     */
    private function shapeGroup(mixed $row, Collection $sites): array
    {
        $siteId = (int) $row->client_site_id;
        $site = $sites->get($siteId);

        return [
            'client_site_id' => $siteId,
            // Empty for a site hard-deleted since its scans were taken; the
            // scans themselves are still readable in the flat view.
            'site_name' => $site?->name,
            'client_name' => $site?->client?->name,
            'zone_name' => $site?->zone?->name,
            'scan_count' => (int) $row->scan_count,
            'last_scan_at' => $row->last_scan_at ? Carbon::parse($row->last_scan_at)->toIso8601String() : null,
            'quality' => [
                'high' => (int) ($row->high_count ?? 0),
                'medium' => (int) ($row->medium_count ?? 0),
                'low' => (int) ($row->low_count ?? 0),
            ],
        ];
    }
}
