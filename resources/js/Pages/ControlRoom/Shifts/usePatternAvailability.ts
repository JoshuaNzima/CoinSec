import { useCallback, useEffect, useState } from 'react';
import { patternRoutes } from './patternRoutes';
import type { PatternAvailabilityDay, PatternAvailabilityResponse } from './patternTypes';

/** What one availability fetch produced, and whether it is still running. */
export interface PatternAvailabilityState {
  /** The verdicts, keyed by guard id as a string (the JSON object's own keys). */
  statuses: Record<string, PatternAvailabilityDay[]>;
  /** Every date the window covers, in order. */
  days: string[];
  loading: boolean;
  error: string | null;
  /** Re-run the fetch for the same window - what a "Refresh" button calls. */
  reload: () => void;
}

/**
 * Ask the server why each guard is working or off across a window.
 *
 * Availability is not stored on the page and not editable here: the same
 * `RotaResolver` the scheduler reads answers it, so what an operator previews
 * and what the roster does cannot disagree. The hook owns the request, its
 * loading state and its failure, so the page only renders the result.
 */
export function usePatternAvailability(guardIds: number[], start: string, end: string): PatternAvailabilityState {
  const [statuses, setStatuses] = useState<Record<string, PatternAvailabilityDay[]>>({});
  const [days, setDays] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  // The ids are a list that a caller re-creates every render; key the effect on
  // its contents rather than its identity, or it would refetch forever.
  const idsKey = guardIds.join(',');

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  useEffect(() => {
    if (!idsKey || !start || !end) {
      setStatuses({});
      setDays([]);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    idsKey.split(',').forEach((id) => params.append('guard_ids[]', id));
    params.set('start', start);
    params.set('end', end);

    fetch(`${patternRoutes.availability()}?${params.toString()}`, {
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Availability could not be loaded.');
        }
        return (await response.json()) as PatternAvailabilityResponse;
      })
      .then((payload) => {
        setStatuses(payload.statuses ?? {});
        setDays(payload.days ?? []);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : 'Availability could not be loaded.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [idsKey, start, end, reloadToken]);

  return { statuses, days, loading, error, reload };
}
