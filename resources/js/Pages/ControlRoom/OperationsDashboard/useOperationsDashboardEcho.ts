import { useCallback, useEffect, useState } from 'react';
import useControlRoomEcho, { type QRScanEvent } from '@/Hooks/useControlRoomEcho';
import { RecentScan } from './types';

export function useOperationsDashboardEcho(initialScans?: RecentScan[]): RecentScan[] {
  const [recentScans, setRecentScans] = useState<RecentScan[]>(initialScans ?? []);

  useEffect(() => {
    setRecentScans((current) => {
      const currentIds = new Set(current.map((scan) => scan.id));
      const newScans = (initialScans ?? []).filter((scan) => !currentIds.has(scan.id));
      return [...newScans, ...current].slice(0, 20);
    });
  }, [initialScans]);

  const handleScanUpdate = useCallback(({ data }: QRScanEvent) => {
    if (!data) return;

    const scan: RecentScan = {
      id: data.id,
      supervisor_name: data.supervisor_name ?? 'Unknown',
      site_name: data.site_name ?? 'Unknown',
      checkpoint_name: '',
      client_name: data.client_name ?? '',
      scanned_at: data.scanned_at ?? new Date().toISOString(),
      location_quality: 'unknown',
      location_verified: data.location_verified ?? false,
    };
    setRecentScans((current) => [scan, ...current.filter((item) => item.id !== scan.id)].slice(0, 20));
  }, []);

  useControlRoomEcho(handleScanUpdate);

  return recentScans;
}
