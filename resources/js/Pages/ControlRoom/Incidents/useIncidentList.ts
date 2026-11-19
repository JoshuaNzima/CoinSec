import { router } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { incidentRoutes } from './incidentRoutes';
import type { IncidentPaginator, IncidentRow, IncidentServerFilters } from './incidentTypes';

// ===================================================================
// Incident list controller (master Wave 3.1, Control Room cluster)
// ===================================================================
// All the list page's state in one place: the filters, the create dialog's open
// flag and the rows the list actually draws.
//
// The old page had no filters at all and no pager - `incidents.data` was mapped
// straight out - so an operator could not narrow the log to open incidents, to
// a severity, or to their own reports, and could not reach page two. The split
// is explicit here: status, severity and "My reports" are server filters the
// controller implements, and the free-text box narrows the page in front of you.
//
// `showAdd` is the `?show_add=1` the deprecated `create()` action redirects
// with; the dialog opens on mount when it is set, which is what keeps that
// redirect a working entry point rather than a dead one.
// ===================================================================

export interface IncidentListController {
  /** The free-text box's value; narrows the current page client-side. */
  search: string;
  /** The active server-side status filter, or `''`. */
  status: string;
  /** The active server-side severity filter, or `''`. */
  severity: string;
  /** The rows to draw: the page, narrowed by `search`. */
  rows: IncidentRow[];
  /** Whether any filter is narrowing what is on screen. */
  isFiltered: boolean;
  /** Whether the create dialog is open. */
  createOpen: boolean;
  setSearch: (value: string) => void;
  selectStatus: (value: string) => void;
  selectSeverity: (value: string) => void;
  /** Reload scoped to incidents the current user reported. */
  showMine: () => void;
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

export function useIncidentList(
  incidents: IncidentPaginator,
  filters: IncidentServerFilters,
  showAdd: boolean,
): IncidentListController {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(filters.status ?? '');
  const [severity, setSeverity] = useState(filters.severity ?? '');
  const [createOpen, setCreateOpen] = useState(showAdd);

  // A new server payload means a new page of rows; the free-text box is not a
  // server filter, so leaving it filled across a page change would silently
  // hide rows the operator just asked for.
  useEffect(() => {
    setSearch('');
  }, [incidents.current_page, status, severity]);

  const visit = useCallback((params: Record<string, string>) => {
    router.get(incidentRoutes.index(), params, { preserveState: true, preserveScroll: true });
  }, []);

  const selectStatus = useCallback(
    (value: string) => {
      setStatus(value);
      visit(withoutBlanks({ status: value, severity }));
    },
    [severity, visit],
  );

  const selectSeverity = useCallback(
    (value: string) => {
      setSeverity(value);
      visit(withoutBlanks({ status, severity: value }));
    },
    [status, visit],
  );

  const showMine = useCallback(() => {
    visit({ mine: '1' });
  }, [visit]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setStatus('');
    setSeverity('');
    visit({});
  }, [visit]);

  const reload = useCallback(() => {
    router.reload();
  }, []);

  const openCreate = useCallback(() => setCreateOpen(true), []);
  const closeCreate = useCallback(() => setCreateOpen(false), []);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return incidents.data;
    return incidents.data.filter(
      (incident) =>
        incident.title?.toLowerCase().includes(term) ||
        incident.location?.toLowerCase().includes(term) ||
        String(incident.id).includes(term),
    );
  }, [incidents.data, search]);

  return {
    search,
    status,
    severity,
    rows,
    isFiltered: Boolean(search || status || severity),
    createOpen,
    setSearch,
    selectStatus,
    selectSeverity,
    showMine,
    clearFilters,
    reload,
    openCreate,
    closeCreate,
  };
}

export default useIncidentList;
