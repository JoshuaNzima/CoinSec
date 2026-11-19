import React from 'react';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { Pagination } from '@/Components/ui/Pagination';
import SiteGroupCard from '@/Components/ControlRoom/SiteGroupCard';
import type { ScanTagFilters, ScanTagPaginator, ScanTagRow, SiteGroup } from '@/types/scanTags';

interface SiteGroupListProps {
  groups: ScanTagPaginator<SiteGroup>;
  filters: ScanTagFilters;
  /** Changes whenever the filter set does, so each card's cache is dropped. */
  filterSignature: string;
  expandedSiteIds: number[];
  pushedRowsBySite: Record<number, ScanTagRow[]>;
  onToggle: (siteId: number) => void;
  onOpenSite: (siteId: number) => void;
  onSelectScan: (row: ScanTagRow) => void;
  /** Driven by the `site_page` key, independent of the flat `page`. */
  onPageChange: (page: number) => void;
}

/**
 * The grouped view's list of sites.
 *
 * The header page is bounded at 25 sites ordered by most recent activity, so
 * a site with nothing in the period never becomes an empty row.
 */
export function SiteGroupList({
  groups,
  filters,
  filterSignature,
  expandedSiteIds,
  pushedRowsBySite,
  onToggle,
  onOpenSite,
  onSelectScan,
  onPageChange,
}: SiteGroupListProps) {
  if (groups.data.length === 0) {
    return (
      <EmptyState
        variant="card"
        title="No scans in this period"
        description="No site has a scan in the selected window. Try a wider period, or clear a filter."
        icon={<IconMapper name="ScanLine" size={24} />}
      />
    );
  }

  return (
    <div className="space-y-3">
      {groups.data.map((group) => (
        <SiteGroupCard
          key={`${group.client_site_id}-${filterSignature}`}
          group={group}
          filters={filters}
          expanded={expandedSiteIds.includes(group.client_site_id)}
          pushedRows={pushedRowsBySite[group.client_site_id] ?? []}
          onToggle={onToggle}
          onOpenSite={onOpenSite}
          onSelectScan={onSelectScan}
        />
      ))}

      {groups.last_page > 1 ? (
        <Pagination
          currentPage={groups.current_page}
          lastPage={groups.last_page}
          total={groups.total}
          perPage={groups.per_page}
          from={groups.from ?? undefined}
          to={groups.to ?? undefined}
          onPageChange={onPageChange}
        />
      ) : null}
    </div>
  );
}

export default SiteGroupList;
