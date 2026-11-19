/**
 * Operations Dashboard — QR scans polling hook
 *
 * Encapsulates the fetch + 30s polling logic for the QR Scans tab.
 * Mirrors the `useMonitoring.ts` pattern: owns the interval, exposes
 * data/loading/refresh, and cleans up on unmount / tab change.
 */
import { useEffect, useRef, useState, useCallback } from 'react';
import { QrScanData } from './types';
import { routes } from './routes';
import { safeRoute } from '@/utils/route';

interface UseQrScansPollingOptions {
  /** Initial data passed from the page props (server-side snapshot). */
  initialData?: QrScanData | null;
  /** Whether the polling should be active (typically: activeTab === 'qr-scans'). */
  enabled: boolean;
  /** Polling interval in ms. Default 30,000. */
  intervalMs?: number;
}

interface UseQrScansPollingReturn {
  /** Current QR scan data (merged initial + polled). */
  data: QrScanData | null;
  /** Whether a manual or automatic fetch is in flight. */
  isRefreshing: boolean;
  /** Timestamp of the last successful fetch. */
  lastRefresh: Date | null;
  /** Trigger a manual refresh (shows loading state). */
  refresh: (showLoading?: boolean) => Promise<void>;
}

export function useQrScansPolling({
  initialData = null,
  enabled,
  intervalMs = 30000,
}: UseQrScansPollingOptions): UseQrScansPollingReturn {
  const [data, setData] = useState<QrScanData | null>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async (showLoading = false) => {
    if (showLoading) setIsRefreshing(true);
    try {
      const response = await fetch(safeRoute(routes.qrScansData));
      if (response.ok) {
        const json: QrScanData = await response.json();
        setData(json);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('Failed to fetch QR data:', error);
    } finally {
      if (showLoading) setIsRefreshing(false);
    }
  }, []);

  // Poll when enabled
  useEffect(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    if (enabled) {
      fetchData(); // initial fetch on tab switch
      pollingRef.current = setInterval(() => fetchData(), intervalMs);
    }
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [enabled, fetchData, intervalMs]);

  return { data, isRefreshing, lastRefresh, refresh: () => fetchData(true) };
}