import React, { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import EmptyState from '@/Components/ui/empty-state';
import type { ShiftTemplateDetail, ShiftTemplateRow } from '../../types';
import { formatShiftClock } from '../shiftDisplay';
import { shiftRoutes } from '../shiftRoutes';

/**
 * One template in full, with the site names resolved for its detail view.
 *
 * The detail resolves site names into a map, so it is fetched on open rather
 * than being carried on every page load. A template whose detail cannot
 * be fetched falls back to the JSON endpoint as a plain navigation, which is
 * what makes a stale or deleted id still land somewhere sensible instead of
 * leaving the dialog empty.
 */
export default function ShiftTemplateViewDialog({
  open,
  onClose,
  templateId,
}: {
  open: boolean;
  onClose: () => void;
  /** The template to show, or null when nothing is open. */
  templateId: number | null;
}) {
  const [detail, setDetail] = useState<ShiftTemplateDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || templateId === null) {
      setDetail(null);
      setFailed(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFailed(false);

    fetch(shiftRoutes.show(templateId), {
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to load the template');
        return response.json() as Promise<ShiftTemplateDetail>;
      })
      .then((payload) => {
        if (!cancelled) setDetail(payload);
      })
      .catch(() => {
        if (cancelled) return;
        setFailed(true);
        // The endpoint also serves a normal page; send the operator there.
        router.visit(shiftRoutes.show(templateId));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, templateId]);

  const template: ShiftTemplateRow | undefined = detail?.shift;

  return (
    <Modal show={open} onClose={onClose} maxWidth="xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="ClipboardList" size={20} className="text-coin-600 dark:text-coin-400" />
          {template ? template.name : 'Shift template'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
          aria-label="Close"
        >
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <div className="space-y-4 bg-white px-6 py-4 dark:bg-gray-900">
        {loading && !template && (
          <p className="flex items-center gap-2 py-6 text-sm text-gray-500 dark:text-gray-400">
            <IconMapper name="Loader2" size={16} className="animate-spin" />
            Loading the template...
          </p>
        )}

        {!loading && failed && (
          <EmptyState
            title="This template could not be loaded"
            description="It may have been removed. Close this dialog and refresh the list."
            size="sm"
          />
        )}

        {template && (
          <>
            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <Detail label="Hours">
                {formatShiftClock(template.start_time)} - {formatShiftClock(template.end_time)}
              </Detail>
              <Detail label="Required guards">{template.required_guards ?? 0}</Detail>
              <Detail label="Supervisor">{template.supervisor?.name ?? 'Not set'}</Detail>
              <Detail label="Status">
                <span className="capitalize">{template.status ?? 'active'}</span>
              </Detail>
              <Detail label="Sites">{describeSites(detail)}</Detail>
            </div>

            {template.description && (
              <div className="text-sm">
                <div className="font-medium text-gray-700 dark:text-gray-300">Description</div>
                <p className="mt-1 text-gray-900 dark:text-gray-100">{template.description}</p>
              </div>
            )}

          </>
        )}
      </div>

      <div className="flex justify-end border-t bg-gray-50 px-6 py-3 dark:border-gray-800 dark:bg-gray-950">
        <Button type="button" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}

/** One labelled value in the detail grid. */
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-medium text-gray-700 dark:text-gray-300">{label}</div>
      <div className="text-gray-900 dark:text-gray-100">{children}</div>
    </div>
  );
}

/** How a template's sites read: a general shift covers everything. */
function describeSites(detail: ShiftTemplateDetail | null): string {
  if (!detail) return '—';
  const shift = detail.shift;
  if (shift.is_global) return 'General (every site)';
  const ids = Array.isArray(shift.sites) ? shift.sites : [];
  if (ids.length === 0) return '—';
  const names = ids.map((id) => detail.sitesMap?.[id] ?? detail.sitesMap?.[String(id)] ?? String(id));
  return names.join(', ');
}
