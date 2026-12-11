// ===================================================================
// Guards page filters (design contract section 6.3)
// ===================================================================
// The page's filter state, the query string it turns into, and the debounced
// server round trip that makes it authoritative. Filters therefore apply to
// the whole scoped list, not just the page that happens to be loaded - which
// is what the Guards Access plan step 6 asks for.
// ===================================================================

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { toGuardQuery } from '@/Pages/Guards/guardPaginator';
import {
  GUARD_PROFILE_STATUSES,
  GUARD_TYPE_OPTIONS,
  normaliseFilterValue,
} from '@/Components/Guards/guardFilterOptions';
import type { GuardListFilters, GuardSortField, SortDirection } from '@/types/guards';

/** How long typing must pause before the list is re-fetched. */
const SEARCH_DEBOUNCE_MS = 350;

/** The page size the list asks for when the payload does not state one. */
const DEFAULT_PER_PAGE = 20;

export interface GuardListFilterDraft {
  search: string;
  status: string;
  profileStatus: string;
  guardType: string;
  sort: GuardSortField;
  dir: SortDirection;
  onDuty: boolean;
}

export interface GuardListFilterApi extends GuardListFilterDraft {
  zoneId: string;
  clientId: string;
  supervisorId: string;
  gradeId: string;
  setProfileStatus: (value: string) => void;
  setSearch: (value: string) => void;
  setStatus: (value: string) => void;
  setGuardType: (value: string) => void;
  setSort: (field: GuardSortField, direction: SortDirection) => void;
  setOnDuty: (value: boolean) => void;
  setZoneId: (value: string) => void;
  setClientId: (value: string) => void;
  setSupervisorId: (value: string) => void;
  setGradeId: (value: string) => void;
  /** True when any filter would narrow the list. */
  hasFilters: boolean;
  /** The query `Pagination` carries to the next page. */
  pageQuery: Record<string, string | number>;
  reset: () => void;
}

export default function useGuardListFilters(initial: Partial<GuardListFilters>, indexUrl: string): GuardListFilterApi {
  const filters =
    initial && typeof initial === 'object' && !Array.isArray(initial)
      ? initial
      : {};

  // An unrecognised value - an old bookmark carrying `status=on_duty`, or
  // `guard_type=all` from before the dropdowns used an empty value - must read
  // as "no filter". The controllers match both columns with an equality, so
  // passing such a value through would return an empty list.
  const [search, setSearch] = useState(filters.search ?? '');
  const [status, setStatus] = useState(normaliseFilterValue(filters.status, GUARD_PROFILE_STATUSES));
  const [profileStatus, setProfileStatus] = useState<string>(filters.profile_status ?? '');
  const [guardType, setGuardType] = useState(normaliseFilterValue(filters.guard_type, GUARD_TYPE_OPTIONS));
  const [sort, setSortField] = useState<GuardSortField>(filters.sort ?? 'name');
  const [dir, setDir] = useState<SortDirection>(filters.dir ?? 'asc');
  const [onDuty, setOnDuty] = useState(
    filters.on_duty === true || filters.on_duty === 1 || filters.on_duty === '1' || filters.on_duty === 'true',
  );
  const [zoneId, setZoneId] = useState(String(filters.zone_id ?? ''));
  const [clientId, setClientId] = useState(String(filters.client_id ?? ''));
  const [supervisorId, setSupervisorId] = useState(String(filters.supervisor_id ?? ''));
  const [gradeId, setGradeId] = useState(String(filters.grade_id ?? ''));
  const perPage = filters.per_page ?? DEFAULT_PER_PAGE;

  const pageQuery = useMemo(
    () =>
      toGuardQuery({
        search,
        status,
        profile_status: profileStatus,
        guard_type: guardType,
        on_duty: onDuty,
        sort,
        dir,
        per_page: perPage,
        zone_id: zoneId,
        client_id: clientId,
        supervisor_id: supervisorId,
        grade_id: gradeId,
        view: filters.view,
      }),
    [search, status, profileStatus, guardType, onDuty, sort, dir, perPage, zoneId, clientId, supervisorId, gradeId, filters.view],
  );

  const hasFilters =
    search.trim() !== '' ||
    status !== '' ||
    profileStatus !== '' ||
    guardType !== '' ||
    onDuty ||
    zoneId !== '' ||
    clientId !== '' ||
    supervisorId !== '' ||
    gradeId !== '';

  // Skip the round trip on the first render: the payload already reflects the
  // filters it was rendered with, so re-fetching would be a wasted request.
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }

    const timer = window.setTimeout(() => {
      router.get(indexUrl, pageQuery, { preserveState: true, preserveScroll: true, replace: true });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [indexUrl, pageQuery]);

  const setSort = useCallback((field: GuardSortField, direction: SortDirection) => {
    setSortField(field);
    setDir(direction);
  }, []);

  const reset = useCallback(() => {
    setSearch('');
    setStatus('');
    setProfileStatus('');
    setGuardType('');
    setSortField('name');
    setDir('asc');
    setOnDuty(false);
    setZoneId('');
    setClientId('');
    setSupervisorId('');
    setGradeId('');
  }, []);

  return {
    search,
    status,
    profileStatus,
    guardType,
    sort,
    dir,
    onDuty,
    zoneId,
    clientId,
    supervisorId,
    gradeId,
    setSearch,
    setStatus,
    setProfileStatus,
    setGuardType,
    setSort,
    setOnDuty,
    setZoneId,
    setClientId,
    setSupervisorId,
    setGradeId,
    hasFilters,
    pageQuery,
    reset,
  };
}
