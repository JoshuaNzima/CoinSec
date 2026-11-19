import { router } from '@inertiajs/react';
import { useCallback, useMemo, useState } from 'react';
import { flagRoutes } from './flagRoutes';
import { flagTargetName } from './flagDisplay';
import type { FlagPaginator, FlagRow, FlagServerFilters } from './flagTypes';

// ===================================================================
// Flags list controller (master Wave 3.1, Control Room cluster)
// ===================================================================
// All the list page's state in one place: the three filters, the create
// dialog's open flag and the rows the table actually draws.
//
// The old body held this inline and mixed two filter styles - a client-side
// search alongside two server round-trips that the controller ignored, so the
// status select worked, the type select did nothing and "My Reports" reloaded
// the same list. The split is now explicit: status, type and "My Reports" are
// server filters (the controller implements all three), and the free-text box
// narrows the page in front of you.
// ===================================================================

export interface FlagListController {
  /** The free-text box's value; narrows the current page client-side. */
  search: string;
  /** The active server-side status filter, or `''`. */
  status: string;
  /** The active server-side target-type filter, or `''`. */
  type: string;
  /** The rows to draw: the page, narrowed by `search`. */
  rows: FlagRow[];
  /** Whether any filter is narrowing what is on screen. */
  isFiltered: boolean;
  /** Whether the create dialog is open. */
  createOpen: boolean;
  setSearch: (value: string) => void;
  selectStatus: (value: string) => void;
  selectType: (value: string) => void;
  /** Reload scoped to flags reported by the current user. */
  showMyFlags: () => void;
  /** Drop every filter and reload the unfiltered list. */
  clearFilters: () => void;
  /** Refetch the current view. */
  reload: () => void;
  openCreate: () => void;
  closeCreate: () => void;
}

/** Drop empty values so an unset filter clears rather than round-trips blank. */
function withoutBlanks(params: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => value !== ''));
}

export function useFlagList(flags: FlagPaginator, filters: FlagServerFilters): FlagListController {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(filters.status ?? '');
  const [type, setType] = useState(filters.type ?? '');
  const [createOpen, setCreateOpen] = useState(false);

  const visit = useCallback((params: Record<string, string>) => {
    router.get(flagRoutes.index(), params, { preserveState: true, preserveScroll: true });
  }, []);

  const selectStatus = useCallback(
    (value: string) => {
      setStatus(value);
      visit(withoutBlanks({ status: value, type }));
    },
    [type, visit],
  );

  const selectType = useCallback(
    (value: string) => {
      setType(value);
      visit(withoutBlanks({ status, type: value }));
    },
    [status, visit],
  );

  const showMyFlags = useCallback(() => {
    visit({ my_flags: '1' });
  }, [visit]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setStatus('');
    setType('');
    visit({});
  }, [visit]);

  const reload = useCallback(() => {
    router.reload();
  }, []);

  const openCreate = useCallback(() => setCreateOpen(true), []);
  const closeCreate = useCallback(() => setCreateOpen(false), []);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return flags.data;
    return flags.data.filter(
      (flag) =>
        flag.reason?.toLowerCase().includes(term) ||
        String(flag.id).includes(term) ||
        flagTargetName(flag).toLowerCase().includes(term),
    );
  }, [flags.data, search]);

  return {
    search,
    status,
    type,
    rows,
    isFiltered: Boolean(search || status || type),
    createOpen,
    setSearch,
    selectStatus,
    selectType,
    showMyFlags,
    clearFilters,
    reload,
    openCreate,
    closeCreate,
  };
}
