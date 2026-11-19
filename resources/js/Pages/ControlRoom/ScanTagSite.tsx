import React, { useCallback, useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Pagination } from '@/Components/ui/Pagination';
import ScanTable from '@/Components/ControlRoom/ScanTable';
import ScanDetailDrawer from '@/Components/ControlRoom/ScanDetailDrawer';
import ScanQualityRollup from '@/Components/ControlRoom/ScanQualityRollup';
import ScanTagsFilterPanel from '@/Components/ControlRoom/ScanTagsFilterPanel';
import { backToScanTags, navigateScanTagSite, openScanTagSite } from '@/utils/scanTagQuery';
import type { ScanTagFilterOverrides, ScanTagSitePageProps } from '@/types/scanTags';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface TimelineStatProps {
  label: string;
  value: number;
  icon: string;
}

/** One period count on the site header. */
function TimelineStat({ label, value, icon }: TimelineStatProps) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        <IconMapper name={icon} size={14} className="shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-lg font-bold text-gray-900 dark:text-gray-50">{value.toLocaleString()}</div>
    </div>
  );
}

/**
 * One site's scan timeline.
 *
 * It is a distinct route rather than a query string on the grouped page, so a
 * site can be linked to directly - and so the back button returns to the
 * grouped view with the operator's filters intact.
 */
export default function ScanTagSite() {
  const { site, summary, scans, filterOptions, filters } = usePage<ScanTagSitePageProps>().props;

  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);

  const hasCoordinates = site.latitude !== null && site.longitude !== null;

  const subtitle = useMemo(
    () => [site.client_name, site.zone_name].filter(Boolean).join(' · ') || 'No client recorded',
    [site.client_name, site.zone_name],
  );

  /**
   * The site filter is this page's identity: choosing another site follows it,
   * and clearing it returns to the grouped overview rather than leaving the
   * page on a site selection it no longer reflects.
   */
  const handleFilterChange = useCallback(
    (overrides: ScanTagFilterOverrides) => {
      if (Object.prototype.hasOwnProperty.call(overrides, 'site')) {
        const next = overrides.site;

        if (next === null || next === undefined || next === '') {
          backToScanTags({ ...filters, site: null });

          return;
        }

        openScanTagSite(Number(next), { ...filters, site: null });

        return;
      }

      navigateScanTagSite(site.id, filters, overrides);
    },
    [filters, site.id],
  );

  const handleReset = useCallback(() => {
    navigateScanTagSite(site.id, {}, { preset: filters.preset, site: site.id });
  }, [filters.preset, site.id]);

  const handlePage = useCallback(
    (page: number) => {
      navigateScanTagSite(site.id, filters, { page });
    },
    [filters, site.id],
  );

  return (
    <AuthenticatedLayout header="Scan Tags">
      <Head title={`${site.name} — Scan Tags`} />
      <PageContainer>
        <PageHeader title={"Scan Tags"} />

      <div className="space-y-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm shadow-black/5 sm:p-4 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
          <button
            type="button"
            onClick={() => backToScanTags(filters)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-coin-700 transition hover:bg-coin-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:text-coin-300 dark:hover:bg-gray-800"
          >
            <IconMapper name="ArrowLeft" size={16} />
            <span>Back to all sites</span>
          </button>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-gray-900 dark:text-gray-50">{site.name}</h2>
              <p className="mt-0.5 truncate text-sm text-gray-600 dark:text-gray-300">{subtitle}</p>
              {site.address ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <IconMapper name="MapPin" size={14} className="shrink-0" />
                  <span className="truncate">{site.address}</span>
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">
                <IconMapper name="MapPin" size={12} className="mr-1 shrink-0" />
                <span>{site.checkpoint_count.toLocaleString()} checkpoints</span>
              </Badge>
              {hasCoordinates ? (
                <Badge variant="outline">
                  <IconMapper name="Navigation" size={12} className="mr-1 shrink-0" />
                  <span className="font-mono text-[11px]">
                    {site.latitude?.toFixed(5)}, {site.longitude?.toFixed(5)}
                  </span>
                </Badge>
              ) : (
                <Badge variant="warning">
                  <IconMapper name="AlertTriangle" size={12} className="mr-1 shrink-0" />
                  <span>No GPS recorded</span>
                </Badge>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <TimelineStat label="Today" value={summary.today} icon="Sun" />
            <TimelineStat label="Last 7 days" value={summary.week} icon="Calendar" />
            <TimelineStat label="Last 30 days" value={summary.month} icon="CalendarDays" />
            <TimelineStat label="All time" value={summary.total} icon="History" />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              Location quality
            </span>
            <ScanQualityRollup quality={summary.quality} />
          </div>
        </div>

        <ScanTagsFilterPanel
          options={filterOptions}
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleReset}
        />

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
          <ScanTable
            rows={scans.data}
            emptyTitle="No scans for this site yet"
            emptyDescription="Nothing has been scanned here in the selected period. Try a wider range."
            onSelect={(row) => setSelectedScanId(row.id)}
          />

          {scans.last_page > 1 ? (
            <Pagination
              currentPage={scans.current_page}
              lastPage={scans.last_page}
              total={scans.total}
              perPage={scans.per_page}
              from={scans.from ?? undefined}
              to={scans.to ?? undefined}
              onPageChange={handlePage}
            />
          ) : null}
        </div>
      </div>

      <ScanDetailDrawer scanTagId={selectedScanId} onClose={() => setSelectedScanId(null)} />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
