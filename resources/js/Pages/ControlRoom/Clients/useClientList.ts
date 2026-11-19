import { useCallback, useState } from 'react';
import { router } from '@inertiajs/react';
import { clientRoutes } from './clientRoutes';
import type { ClientIndexQuery } from './clientRoutes';
import type { ClientServerFilters } from './clientTypes';

// ===================================================================
// Client list state (master Wave 3.1, Control Room cluster)
// ===================================================================
// The two pending filter values, the three tab actions and the reload that
// carries them back to the server. Lifting them out of the page body is what
// lets the page be a shell that hands one `list` object to the filters bar and
// the paginator.
//
// The tab actions apply immediately - that is what the old body did, and it is
// what the tab strip reads as - while the search box waits for Apply.
// ===================================================================

export interface ClientListController {
  /** The pending search value; only sent on Apply or a tab change. */
  search: string;
  setSearch: (value: string) => void;
  /** The pending status value; a tab click both sets and applies it. */
  status: string;
  setStatus: (value: string) => void;
  /** Reload the list with the pending search and status. */
  apply: () => void;
  /** Select a tab: set the status and reload at once. */
  selectStatus: (value: string) => void;
  /** Drop both filters and reload the unfiltered list. */
  reset: () => void;
  /** Follow one of the paginator's own links, keeping the filters. */
  visitPage: (url: string) => void;
}

/**
 * The client list's own state and handlers.
 *
 * `filters` are the server's last-applied values, used only to seed the two
 * pending inputs - once mounted, the inputs are the source of truth until the
 * reader applies them.
 */
export function useClientList(filters: ClientServerFilters): ClientListController {
  const [search, setSearch] = useState(filters.search ?? '');
  const [status, setStatus] = useState(filters.status ?? '');

  const load = useCallback((nextSearch: string, nextStatus: string) => {
    const query: ClientIndexQuery = {
      search: nextSearch || undefined,
      status: nextStatus || undefined,
    };
    router.get(clientRoutes.index(), query, { preserveState: true, preserveScroll: true });
  }, []);

  const apply = useCallback(() => {
    load(search, status);
  }, [load, search, status]);

  const selectStatus = useCallback(
    (value: string) => {
      setStatus(value);
      load(search, value);
    },
    [load, search],
  );

  const reset = useCallback(() => {
    setSearch('');
    setStatus('');
    load('', '');
  }, [load]);

  const visitPage = useCallback(
    (url: string) => {
      router.get(
        url,
        { search: search || undefined, status: status || undefined },
        { preserveScroll: true, preserveState: true },
      );
    },
    [search, status],
  );

  return { search, setSearch, status, setStatus, apply, selectStatus, reset, visitPage };
}
