import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { Pagination } from '@/Components/ui/Pagination';
import MapView from '@/Components/ControlRoom/MapView';
import ScanTable from '@/Components/ControlRoom/ScanTable';
import ScanDetailDrawer from '@/Components/ControlRoom/ScanDetailDrawer';
import ScanTagsTabs from '@/Components/ControlRoom/ScanTagsTabs';
import ScanTagsSummaryBar from '@/Components/ControlRoom/ScanTagsSummaryBar';
import ScanTagsFilterPanel from '@/Components/ControlRoom/ScanTagsFilterPanel';
import ScanTagsViewToggle from '@/Components/ControlRoom/ScanTagsViewToggle';
import SiteGroupList from '@/Components/ControlRoom/SiteGroupList';
import useScanTagStream from '@/Hooks/useScanTagStream';
import { HISTORY_PRESET, LIVE_PRESET, navigateScanTags, openScanTagSite } from '@/utils/scanTagQuery';
import type {
  ScanTagFilterOverrides,
  ScanTagRow,
  ScanTagTab,
  ScanTagViewMode,
  ScanTagsPageProps,
} from '@/types/scanTags';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


/** The window each tab opens on when the operator has not chosen one. */
function defaultPresetFor(tab: ScanTagTab): string {
  return tab === 'history' ? HISTORY_PRESET : LIVE_PRESET;
}

export default function ScanTags() {
  const { tab, mode, groups, tags, summary, filterOptions, filters, period } = usePage<ScanTagsPageProps>().props;

  const [expandedSiteIds, setExpandedSiteIds] = useState<number[]>([]);
  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);

  const stream = useScanTagStream({
    enabled: tab === 'live',
    resetKey: `${tab}|${filters.preset}|${filters.from}|${filters.to}|${filters.site}|${filters.client}|${filters.zone}|${filters.supervisor}|${filters.origin}|${filters.quality}|${filters.q}`,
  });

  const { clear: clearStream } = stream;

  // A new result set means the open groups belong to rows that are gone.
  useEffect(() => {
    setExpandedSiteIds([]);
  }, [
    tab,
    mode,
    filters.preset,
    filters.from,
    filters.to,
    filters.site,
    filters.client,
    filters.zone,
    filters.supervisor,
    filters.origin,
    filters.quality,
    filters.q,
  ]);

  const filterSignature = `${filters.preset}|${filters.from}|${filters.to}|${filters.origin}|${filters.quality}|${filters.q}`;

  const toggleSite = useCallback((siteId: number) => {
    setExpandedSiteIds((previous) =>
      previous.includes(siteId) ? previous.filter((id) => id !== siteId) : [...previous, siteId],
    );
  }, []);

  const applyFilters = useCallback(
    (overrides: ScanTagFilterOverrides) => {
      clearStream();
      navigateScanTags(filters, overrides);
    },
    [filters, clearStream],
  );

  const handleTabChange = useCallback(
    (next: ScanTagTab) => {
      clearStream();
      navigateScanTags(filters, { tab: next, preset: defaultPresetFor(next) });
    },
    [filters, clearStream],
  );

  const handleModeChange = useCallback(
    (next: ScanTagViewMode) => {
      navigateScanTags(filters, { mode: next });
    },
    [filters],
  );

  const handleReset = useCallback(() => {
    clearStream();
    navigateScanTags({}, { tab, mode, preset: defaultPresetFor(tab) });
  }, [clearStream, tab, mode]);

  const handleOpenSite = useCallback(
    (siteId: number) => {
      openScanTagSite(siteId, filters);
    },
    [filters],
  );

  const handleSitePage = useCallback(
    (page: number) => {
      navigateScanTags(filters, { site_page: page });
    },
    [filters],
  );

  const handlePage = useCallback(
    (page: number) => {
      navigateScanTags(filters, { page });
    },
    [filters],
  );

  /** Pushed scans whose site is not on this page, so the operator knows to look. */
  const offPageSiteCount = useMemo(() => {
    if (!groups) {
      return 0;
    }

    const visible = new Set(groups.data.map((group) => group.client_site_id));

    return Object.keys(stream.pushedRowsBySite)
      .map(Number)
      .filter((siteId) => !visible.has(siteId)).length;
  }, [groups, stream.pushedRowsBySite]);

  const flatRows: ScanTagRow[] = useMemo(
    () => [...stream.pushedRows, ...(tags?.data ?? [])],
    [stream.pushedRows, tags],
  );

  return (
    <AuthenticatedLayout header="Scan Tags">
      <Head title="Scan Tags" />
      <PageContainer>
        <PageHeader title={"Scan Tags"} />

      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm shadow-black/5 sm:p-4 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <ScanTagsTabs value={tab} onChange={handleTabChange} />
            <ScanTagsViewToggle value={mode} onChange={handleModeChange} />
          </div>

          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            {tab === 'live'
              ? 'Scans from the last 24 hours, grouped by site and updated as they arrive.'
              : 'Every previous scan. Pick a period to reach anything older than the live window.'}
          </p>
        </div>

        <ScanTagsSummaryBar summary={summary} period={period} />

        <ScanTagsFilterPanel options={filterOptions} filters={filters} onChange={applyFilters} onReset={handleReset} />

        {offPageSiteCount > 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-coin-200 bg-coin-50 px-3 py-2 text-sm text-coin-900 dark:border-gray-800 dark:bg-gray-900 dark:text-coin-200">
            <IconMapper name="Radio" size={16} className="shrink-0" />
            <span>
              {offPageSiteCount === 1
                ? 'A new scan arrived for a site that is not on this page.'
                : `New scans arrived for ${offPageSiteCount} sites that are not on this page.`}
            </span>
          </div>
        ) : null}

        {mode === 'grouped' && groups ? (
          <SiteGroupList
            groups={groups}
            filters={filters}
            filterSignature={filterSignature}
            expandedSiteIds={expandedSiteIds}
            pushedRowsBySite={stream.pushedRowsBySite}
            onToggle={toggleSite}
            onOpenSite={handleOpenSite}
            onSelectScan={(row) => setSelectedScanId(row.id)}
            onPageChange={handleSitePage}
          />
        ) : null}

        {mode === 'flat' && tags ? (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
            <ScanTable
              rows={flatRows}
              showSite
              emptyTitle={tab === 'live' ? 'No scans in the last 24 hours' : 'No scans match these filters'}
              emptyDescription="Try a wider period, or clear a filter you have applied."
              onSelect={(row) => setSelectedScanId(row.id)}
            />

            {tags.last_page > 1 ? (
              <Pagination
                currentPage={tags.current_page}
                lastPage={tags.last_page}
                total={tags.total}
                perPage={tags.per_page}
                from={tags.from ?? undefined}
                to={tags.to ?? undefined}
                onPageChange={handlePage}
              />
            ) : null}
          </div>
        ) : null}

        {mode === 'map' && tags ? (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
            {tags.data.length === 0 ? (
              <EmptyState
                title="No scans to plot"
                description="No scan in this period carries a GPS fix."
                icon={<IconMapper name="MapPin" size={24} />}
              />
            ) : (
              <div className="h-[600px] w-full">
                <MapView tags={tags.data} />
              </div>
            )}

            {tags.last_page > 1 ? (
              <Pagination
                currentPage={tags.current_page}
                lastPage={tags.last_page}
                total={tags.total}
                perPage={tags.per_page}
                from={tags.from ?? undefined}
                to={tags.to ?? undefined}
                onPageChange={handlePage}
              />
            ) : null}
          </div>
        ) : null}
      </div>

      <ScanDetailDrawer scanTagId={selectedScanId} onClose={() => setSelectedScanId(null)} />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
