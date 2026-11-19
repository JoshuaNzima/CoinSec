import React, { useMemo } from 'react';
import { router } from '@inertiajs/react';
import { Pagination } from '@/Components/ui/Pagination';
import type { Down, Paginator } from '../types';

/**
 * The Control Room paginator.
 *
 * Laravel's `links` array carries a fully-built URL per page - including any
 * `status` filter the request arrived with - so the page number is mapped back
 * onto those URLs rather than rebuilt from the route. Rebuilding would silently
 * drop the filter; reusing the link keeps the next page's query identical to
 * the current one's.
 *
 * The rendering itself is the shared `Components/ui/Pagination`, which is
 * windowed and collapses to prev/next on a phone.
 */
export default function DownsPagination({ paginator }: { paginator: Paginator<Down> }) {
  const urlByPage = useMemo(() => {
    const map = new Map<number, string>();
    for (const link of paginator.links) {
      const page = Number(link.label);
      if (link.url && Number.isInteger(page)) {
        map.set(page, link.url);
      }
    }
    return map;
  }, [paginator.links]);

  return (
    <Pagination
      currentPage={paginator.current_page}
      lastPage={paginator.last_page}
      total={paginator.total}
      perPage={paginator.per_page}
      from={paginator.from ?? 0}
      to={paginator.to ?? 0}
      onPageChange={(page) => {
        const url = urlByPage.get(page);
        if (url) {
          router.get(url, {}, { preserveScroll: true });
        }
      }}
    />
  );
}
