import React, { useEffect, useState } from 'react';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { fetchMonitoringSite } from '../monitoringApi';
import type { MonitoringSiteDetails } from '../monitoringTypes';

/** Format a coordinate that may arrive as a number, a string or null. */
function formatCoordinate(value: number | null | undefined): string {
  if (value === null || value === undefined) return '-';
  return typeof value === 'number' ? value.toFixed(6) : String(value);
}

/**
 * The per-site drilldown: client, address, coverage, today's attendance and the
 * guards currently assigned.
 *
 * The dialog fetches its own record when `siteId` changes, so the page holds no
 * site-detail state of its own and the modal's loading and empty states live
 * with the modal. An in-flight request is aborted when the dialog closes or the
 * operator clicks a different site, so a slow first site cannot overwrite a
 * fast second one.
 */
export default function SiteDetailsDialog({ siteId, onClose }: { siteId: number | null; onClose: () => void }) {
  const [details, setDetails] = useState<MonitoringSiteDetails | null>(null);
  const [isLoading, setLoading] = useState(false);

  useEffect(() => {
    if (siteId === null) {
      setDetails(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setDetails(null);

    void fetchMonitoringSite(siteId, controller.signal).then((record) => {
      if (controller.signal.aborted) return;
      setDetails(record);
      setLoading(false);
    });

    return () => controller.abort();
  }, [siteId]);

  return (
    <Dialog open={siteId !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{details?.name || 'Site details'}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {isLoading && <div className="text-sm text-gray-500 dark:text-gray-400">Loading...</div>}

          {!isLoading && !details && (
            <EmptyState
              variant="inline"
              size="sm"
              title="Site details unavailable"
              description="The site could not be loaded. Close and try again, or refresh the board."
              icon={<IconMapper name="MapPin" size={24} />}
            />
          )}

          {!isLoading && details && (
            <>
              <div className="text-sm text-gray-700 dark:text-gray-300">
                <div>Client: {details.client || '-'}</div>
                <div>Address: {details.address || '-'}</div>
                <div>Status: {details.status}</div>
                <div>
                  Coverage: {details.coverageStatus} - On duty: {details.onDuty} / Required: {details.required}
                </div>
                <div>
                  Location: {formatCoordinate(details.latitude)}, {formatCoordinate(details.longitude)}
                </div>
              </div>

              <div className="border-t pt-3 dark:border-gray-700">
                <div className="mb-1 text-sm font-medium text-gray-900 dark:text-gray-100">Attendance today</div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Present: {details.attendanceSummary?.present ?? 0} - Late:{' '}
                  {details.attendanceSummary?.late ?? 0} - Absent: {details.attendanceSummary?.absent ?? 0} - On duty:{' '}
                  {details.attendanceSummary?.on_duty ?? 0}
                </div>
              </div>

              <div className="border-t pt-3 dark:border-gray-700">
                <div className="mb-1 text-sm font-medium text-gray-900 dark:text-gray-100">Assigned guards</div>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {details.assignedGuards.map((guard) => (
                    <div
                      key={guard.id}
                      className="flex items-center justify-between rounded-md bg-gray-50 p-2 text-sm dark:bg-gray-700"
                    >
                      <span className="text-gray-900 dark:text-gray-100">{guard.name}</span>
                      <span className="text-xs capitalize text-gray-500 dark:text-gray-400">{guard.status}</span>
                    </div>
                  ))}
                  {details.assignedGuards.length === 0 && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">No assigned guards</div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
