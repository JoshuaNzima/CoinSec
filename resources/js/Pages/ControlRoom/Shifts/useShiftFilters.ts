import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { shiftRoutes } from './shiftRoutes';
import type { ShiftServerFilters } from '../types';

/** Where the last applied filter set is remembered between visits. */
const STORAGE_KEY = 'controlroom_shifts_filters';

/** The filter values the bar edits, keyed the way the query string is. */
export interface ShiftFilterState {
  search: string;
  zone_id: number | '';
  supervisor_id: number | '';
  site_id: number | '';
  date_from: string;
  date_to: string;
  guard_type: string;
}

/** The filter keys, in the order the active-filter chips render. */
export const SHIFT_FILTER_KEYS = [
  'search',
  'guard_type',
  'zone_id',
  'supervisor_id',
  'site_id',
  'date_from',
  'date_to',
] as const;

export type ShiftFilterKey = (typeof SHIFT_FILTER_KEYS)[number];

/** What a cleared filter holds. */
const EMPTY_FILTERS: ShiftFilterState = {
  search: '',
  zone_id: '',
  supervisor_id: '',
  site_id: '',
  date_from: '',
  date_to: '',
  guard_type: '',
};

/** Seed the client state from the values the controller echoed back. */
export function stateFromServer(filters: ShiftServerFilters): ShiftFilterState {
  return {
    search: filters.search ?? '',
    zone_id: filters.zone_id ?? '',
    supervisor_id: filters.supervisor_id ?? '',
    site_id: filters.site_id ?? '',
    date_from: filters.date_from ?? '',
    date_to: filters.date_to ?? '',
    guard_type: filters.guard_type ?? '',
  };
}

/**
 * Serialise the state into query parameters, dropping the empty ones.
 *
 * The controller reads each filter with `$request->query()` and treats an empty
 * value as absent, so sending `zone_id=''` and omitting the key mean the same
 * thing - but the omitted key keeps the URL and the localStorage copy honest.
 */
export function toQueryParams(state: ShiftFilterState): Record<string, string> {
  const params: Record<string, string> = {};
  SHIFT_FILTER_KEYS.forEach((key) => {
    const value = state[key];
    if (value !== '' && value !== null && value !== undefined) {
      params[key] = String(value);
    }
  });
  return params;
}

/** Whether any filter is set - the page uses it to decide whether to show the chips. */
export function hasActiveFilters(state: ShiftFilterState): boolean {
  return SHIFT_FILTER_KEYS.some((key) => state[key] !== '' && state[key] !== null && state[key] !== undefined);
}

/**
 * The shift filters: their edited values, and the three navigation paths that
 * write them back to the server.
 *
 * The page used to hold seven `useState` cells, a restore effect, an apply, a
 * reset and seven near-identical "remove this one chip" handlers - each one
 * re-deriving the full parameter set inline, which is how one of them came to
 * forget `guard_type`. All of that is one state object and one `navigate` here.
 */
export function useShiftFilters(filters: ShiftServerFilters) {
  const [state, setState] = useState<ShiftFilterState>(() => stateFromServer(filters));
  const restoredRef = useRef(false);

  const navigate = useCallback((next: ShiftFilterState, persist: boolean) => {
    const params = toQueryParams(next);
    if (persist) {
      try {
        if (Object.keys(params).length) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Private browsing blocks storage; the filter still applies for this navigation.
      }
    }
    router.get(shiftRoutes.index(), params, { preserveScroll: true, preserveState: true, replace: true });
  }, []);

  /** Set one filter's edited value. The server is not touched until `apply`. */
  const setFilter = useCallback(<K extends ShiftFilterKey>(key: K, value: ShiftFilterState[K]) => {
    setState((previous) => ({ ...previous, [key]: value }));
  }, []);

  /** Send the edited values. */
  const apply = useCallback(() => navigate(state, true), [navigate, state]);

  /** Send nothing and forget the remembered set. */
  const reset = useCallback(() => {
    setState(EMPTY_FILTERS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to forget.
    }
    navigate(EMPTY_FILTERS, false);
  }, [navigate]);

  /** Drop one filter and send the rest - what an active-filter chip does. */
  const clear = useCallback(
    (key: ShiftFilterKey) => {
      const next: ShiftFilterState = { ...state, [key]: EMPTY_FILTERS[key] };
      setState(next);
      navigate(next, true);
    },
    [navigate, state],
  );

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    // A server-sent filter set wins over the remembered one.
    if (hasActiveFilters(stateFromServer(filters))) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved) as Partial<ShiftFilterState>;
      const restored = { ...EMPTY_FILTERS, ...stateFromServer(parsed as ShiftServerFilters) };
      if (!hasActiveFilters(restored)) return;
      setState(restored);
      navigate(restored, false);
    } catch {
      // A malformed or unreadable entry is simply ignored.
    }
    // Mount-only: the server set is read once, and the ref makes the guard explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, setFilter, apply, reset, clear };
}
