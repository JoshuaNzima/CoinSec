import React, { useEffect, useState } from 'react';
import { Badge } from '@/Components/ui/badge';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { safeRoute } from '@/utils/route';
import type { GuardAssignment, GuardDetails } from '../types';

/** One labelled read-only field in the details grid. */
function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <span className="text-gray-500 dark:text-gray-400">{label}</span>
      <p className="font-medium text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  );
}

/**
 * The guard-details dialog, opened from a down's guard link on every surface.
 *
 * It fetches its own payload by id rather than taking a guard object, because a
 * down carries only a name and an employee id - the phone, status and assignment
 * history come from the endpoint and would bloat every down row to carry.
 *
 * The endpoint differs per mode (Zone Commander reads the shared read-only
 * `guards.json`, the other two their own prefix), so the resolved route name is
 * a prop rather than something this component works out.
 */
export default function GuardDetailsModal({
  guardId,
  routeName,
  onClose,
}: {
  guardId: number | null;
  /** The resolved guard-JSON route name for the current mode. */
  routeName: string;
  onClose: () => void;
}) {
  const [guard, setGuard] = useState<GuardDetails | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!guardId) return;

    let active = true;
    setLoading(true);

    fetch(safeRoute(routeName, guardId), { headers: { Accept: 'application/json' } })
      .then((response) => response.json())
      .then((data: GuardDetails) => {
        if (active) setGuard(data);
      })
      .catch(() => {
        if (active) setGuard({ error: 'Failed to load' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [guardId, routeName]);

  return (
    <Dialog open={!!guardId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Guard Details</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading...</p>}

          {!loading && guard?.error && <p className="text-sm text-red-600 dark:text-red-400">{guard.error}</p>}

          {!loading && guard && !guard.error && (
            <>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <DetailField label="Name" value={guard.name ?? '-'} />
                <DetailField label="Employee ID" value={guard.employee_id ?? '-'} />
                <DetailField label="Phone" value={guard.phone || '-'} />
                <DetailField label="Status" value={guard.status || '-'} />
              </div>

              {Array.isArray(guard.assignments) && guard.assignments.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Assignments</h4>
                  <div className="space-y-2">
                    {guard.assignments.map((assignment: GuardAssignment) => (
                      <div
                        key={assignment.id}
                        className="flex items-center justify-between gap-3 rounded-md bg-gray-50 p-2 text-sm dark:bg-gray-800/50"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-gray-900 dark:text-gray-200">
                            {assignment.site?.client?.name || 'Client'} - {assignment.site?.name || 'Site'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {assignment.start_date}
                            {assignment.end_date && ` to ${assignment.end_date}`}
                          </div>
                        </div>
                        <Badge
                          className={
                            assignment.is_active
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400'
                              : 'bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400'
                          }
                        >
                          {assignment.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
