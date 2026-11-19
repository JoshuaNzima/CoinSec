// ===================================================================
// The live-monitoring board's data hook (master Wave 3.1)
// ===================================================================
// The page used to hold eight pieces of state, a polling interval, an
// `AbortController` ref and the fetch logic inline, all interleaved with the
// render tree - which is most of why it reached 687 lines. The hook owns that
// machine and nothing else: the page reads the values off it and hands them to
// the cards. A window change aborts the request in flight and starts a fresh
// one, so a slow 24h query can never land after a fast 15m one and overwrite
// it.
// ===================================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMonitoringSnapshot } from './monitoringApi';
import { DEFAULT_MONITORING_RANGE, DEFAULT_MONITORING_REFRESH_MS } from './monitoringRoutes';
import type {
  MonitoringEvent,
  MonitoringGuard,
  MonitoringMetrics,
  MonitoringSite,
  MonitoringSla,
} from './monitoringTypes';

/** The figures the board starts with before its first fetch resolves. */
const EMPTY_METRICS: MonitoringMetrics = {
  activeSites: 0,
  guardsOnDuty: 0,
  activeAlerts: 0,
  activeFlags: 0,
  activeIncidents: 0,
  systemStatus: 'online',
};

/** The props the controller renders the page with, used to seed the hook. */
export interface UseMonitoringOptions {
  initialMetrics?: MonitoringMetrics;
  initialSites?: MonitoringSite[];
  initialGuards?: MonitoringGuard[];
  initialEvents?: MonitoringEvent[];
  initialSla?: MonitoringSla | null;
  initialRange?: string;
}

/** How many failed refreshes pass before the error banner is worth showing. */
const ERROR_BANNER_THRESHOLD = 2;

/**
 * Own the live snapshot: its figures, its window, its polling and its errors.
 *
 * The interval is recreated whenever the window or the interval changes, and
 * the mount effect aborts any request still in flight on unmount, so a closed
 * board leaves no timer and no pending response behind.
 */
export function useMonitoring({
  initialMetrics,
  initialSites = [],
  initialGuards = [],
  initialEvents = [],
  initialSla = null,
  initialRange = DEFAULT_MONITORING_RANGE,
}: UseMonitoringOptions = {}) {
  const [metrics, setMetrics] = useState<MonitoringMetrics>(initialMetrics ?? EMPTY_METRICS);
  const [sites, setSites] = useState<MonitoringSite[]>(initialSites);
  const [guards, setGuards] = useState<MonitoringGuard[]>(initialGuards);
  const [events, setEvents] = useState<MonitoringEvent[]>(initialEvents);
  const [sla, setSla] = useState<MonitoringSla | null>(initialSla);

  const [range, setRange] = useState<string>(initialRange);
  const [refreshMs, setRefreshMs] = useState<number>(DEFAULT_MONITORING_REFRESH_MS);

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (withRange: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const snapshot = await fetchMonitoringSnapshot(withRange, controller.signal);

      setMetrics(snapshot.metrics ?? EMPTY_METRICS);
      setSites(snapshot.liveStatus ?? []);
      setGuards(snapshot.guards ?? []);
      setEvents(snapshot.events ?? []);
      setSla(snapshot.sla ?? null);
      setLastUpdated(new Date());
      setError(null);
      setRetryCount(0);
    } catch (err) {
      // A superseded request is not a failure - the newer one is already on
      // its way and will set the state.
      if (err instanceof Error && err.name === 'AbortError') return;

      setError(err instanceof Error ? err.message : 'Failed to fetch monitoring data');
      setRetryCount((count) => count + 1);
    }
  }, []);

  useEffect(() => {
    void load(range);

    const timer = refreshMs > 0 ? window.setInterval(() => void load(range), refreshMs) : null;

    return () => {
      if (timer !== null) window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [range, refreshMs, load]);

  const refresh = useCallback(() => {
    void load(range);
  }, [load, range]);

  const retry = useCallback(() => {
    setRetryCount(0);
    void load(range);
  }, [load, range]);

  return {
    metrics,
    sites,
    guards,
    events,
    sla,
    range,
    setRange,
    refreshMs,
    setRefreshMs,
    lastUpdated,
    error,
    showError: error !== null && retryCount > ERROR_BANNER_THRESHOLD,
    refresh,
    retry,
  };
}

export default useMonitoring;
