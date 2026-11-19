import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import {
  buildRosterCalendarRange,
  parseRosterMonth,
  rosterCalendarDays,
  rosterYmd,
} from './rosterDisplay';
import type { RosterEvent, RosterEventsResponse } from './rosterTypes';

// ===================================================================
// Roster calendar state (master Wave 3.1, Control Room cluster)
// ===================================================================
// The month the grid shows and the holiday/off-day feed it overlays, in one
// hook. The old page body owned this inline: a `month` state, three calendar
// helpers above the component, a `loadEvents` callback, an effect that called
// it, and a `loading` flag - all interleaved with the markup that renders them.
//
// Two things this fixes beyond the move:
//
//  1. The fetch had no abort handling, so stepping through months quickly left
//     an older response to overwrite a newer one - the grid could settle on the
//     wrong month's events. Every request now carries an `AbortController` and
//     only the newest one is allowed to write state.
//  2. A failed request left the previous month's events on screen, quietly
//     mislabelling them as the new month's. A failure now clears the overlay
//     instead of lying about it.
// ===================================================================

/** How many cells a day's overlay shows before it collapses to "+n more". */
export const ROSTER_DAY_EVENT_PREVIEW_COUNT = 2;

export interface RosterEventsController {
  /** The month the grid is centred on. */
  month: Date;
  /** `September 2026`, as the calendar header prints it. */
  monthLabel: string;
  /** Every cell in the grid, oldest first. */
  days: Date[];
  /** The grid's bounds, which is also the feed's fetch window. */
  gridStart: Date;
  gridEnd: Date;
  /** The loaded overlay, keyed by `Y-m-d`. */
  eventsByDay: Map<string, RosterEvent[]>;
  /** True while a month's feed is in flight. */
  loading: boolean;
  /** Refetch the visible window after a write. */
  reload: () => void;
  /** Step the grid one month back. */
  goToPreviousMonth: () => void;
  /** Step the grid one month forward. */
  goToNextMonth: () => void;
  /** Jump back to the current month. */
  goToCurrentMonth: () => void;
}

/**
 * Read the calendar overlay for the window the grid currently shows.
 *
 * @param initialMonth `Y-m-01`, the month the server opened the page on.
 */
export function useRosterEvents(initialMonth: string): RosterEventsController {
  const [month, setMonth] = useState<Date>(() => parseRosterMonth(initialMonth));
  const [events, setEvents] = useState<RosterEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const { gridStart, gridEnd } = useMemo(() => buildRosterCalendarRange(month), [month]);
  const days = useMemo(() => rosterCalendarDays(gridStart, gridEnd), [gridStart, gridEnd]);

  /** Guards against an out-of-order response overwriting a newer one. */
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    const load = async () => {
      setLoading(true);
      try {
        const url = `${rosterRoutes.events()}?start=${rosterYmd(gridStart)}&end=${rosterYmd(gridEnd)}`;
        const response = await fetch(url, {
          headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
          signal: controller.signal,
        });

        if (!response.ok) {
          setEvents([]);
          return;
        }

        const json = (await response.json()) as RosterEventsResponse;
        setEvents(Array.isArray(json.events) ? json.events : []);
      } catch (error) {
        // An abort is this hook's own doing - the newer request owns the state.
        if ((error as { name?: string } | null)?.name === 'AbortError') {
          return;
        }
        setEvents([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => controller.abort();
  }, [gridStart, gridEnd, reloadToken]);

  const eventsByDay = useMemo(() => {
    const byDay = new Map<string, RosterEvent[]>();
    for (const event of events) {
      const bucket = byDay.get(event.date);
      if (bucket) {
        bucket.push(event);
      } else {
        byDay.set(event.date, [event]);
      }
    }
    return byDay;
  }, [events]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const goToPreviousMonth = useCallback(
    () => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1)),
    [],
  );

  const goToNextMonth = useCallback(
    () => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1)),
    [],
  );

  const goToCurrentMonth = useCallback(() => setMonth(parseRosterMonth(undefined)), []);

  return {
    month,
    monthLabel: month.toLocaleString(undefined, { month: 'long', year: 'numeric' }),
    days,
    gridStart,
    gridEnd,
    eventsByDay,
    loading,
    reload,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
  };
}
