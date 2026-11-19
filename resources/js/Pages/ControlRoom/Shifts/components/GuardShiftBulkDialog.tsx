import React, { useEffect } from 'react';
import { router, useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { GuardShiftBulkAction, GuardShiftBulkFormData, ShiftGuardOption, ShiftSiteOption } from '../../types';
import { shiftRoutes } from '../shiftRoutes';

const FIELD_CLASS =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-gray-900 dark:text-gray-100';

/** The three actions, with the label the select shows for each. */
const BULK_ACTIONS: { value: GuardShiftBulkAction; label: string }[] = [
  { value: 'cancel', label: 'Cancel these shifts' },
  { value: 'reassign_guard', label: 'Reassign the guard' },
  { value: 'reassign_site', label: 'Reassign the site' },
];

/**
 * One action over many rostered shifts at once.
 *
 * Each action needs a different input - a cancel needs a reason, the two
 * reassignments need the replacement - so the dialog shows only the field the
 * chosen action reads and requires before it will submit. Shifts that are
 * already underway or done are skipped server-side, and the flash message
 * reports how many of each.
 */
export default function GuardShiftBulkDialog({
  open,
  onClose,
  shiftIds,
  guards,
  sites,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** The rostered shifts the action applies to. */
  shiftIds: number[];
  guards: ShiftGuardOption[];
  sites: ShiftSiteOption[];
  /** Called after a successful run so the page can clear the selection and refresh. */
  onSaved: () => void;
}) {
  const { data, setData, processing, errors, reset } = useForm<GuardShiftBulkFormData>({
    action: 'cancel',
    reason: '',
    guard_id: '',
    client_site_id: '',
  });

  useEffect(() => {
    if (!open) return;
    reset();
    setData('action', 'cancel');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const needsReason = data.action === 'cancel';
  const needsGuard = data.action === 'reassign_guard';
  const needsSite = data.action === 'reassign_site';

  const disabled =
    processing ||
    shiftIds.length === 0 ||
    (needsReason && data.reason.trim() === '') ||
    (needsGuard && !data.guard_id) ||
    (needsSite && !data.client_site_id);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    router.post(
      shiftRoutes.guardShiftBulk(),
      {
        shift_ids: shiftIds,
        action: data.action,
        reason: needsReason ? data.reason : undefined,
        guard_id: needsGuard ? data.guard_id : undefined,
        client_site_id: needsSite ? data.client_site_id : undefined,
      },
      {
        preserveScroll: true,
        onSuccess: () => onSaved(),
      },
    );
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Layers" size={20} className="text-coin-600 dark:text-coin-400" />
          Bulk shift actions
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

      <div className="bg-white px-6 py-4 dark:bg-gray-900">
        <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
          {shiftIds.length} shift{shiftIds.length === 1 ? '' : 's'} selected.
        </p>

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className={LABEL_CLASS} htmlFor="guard-shift-bulk-action">
              Action
            </label>
            <select
              id="guard-shift-bulk-action"
              className={FIELD_CLASS}
              value={data.action}
              onChange={(event) => setData('action', event.target.value as GuardShiftBulkAction)}
              disabled={processing}
            >
              {BULK_ACTIONS.map((action) => (
                <option key={action.value} value={action.value}>
                  {action.label}
                </option>
              ))}
            </select>
            {errors.action && <p className="mt-1 text-xs text-red-600">{errors.action}</p>}
          </div>

          {needsReason && (
            <div>
              <label className={LABEL_CLASS} htmlFor="guard-shift-bulk-reason">
                Reason
              </label>
              <textarea
                id="guard-shift-bulk-reason"
                rows={3}
                className={FIELD_CLASS}
                value={data.reason}
                onChange={(event) => setData('reason', event.target.value)}
                disabled={processing}
              />
              {errors.reason && <p className="mt-1 text-xs text-red-600">{errors.reason}</p>}
            </div>
          )}

          {needsGuard && (
            <div>
              <label className={LABEL_CLASS} htmlFor="guard-shift-bulk-guard">
                Guard
              </label>
              <select
                id="guard-shift-bulk-guard"
                className={FIELD_CLASS}
                value={data.guard_id}
                onChange={(event) => setData('guard_id', event.target.value ? Number(event.target.value) : '')}
                disabled={processing}
              >
                <option value="">Select guard</option>
                {guards.map((guard) => (
                  <option key={guard.id} value={guard.id}>
                    {guard.name}
                    {guard.employee_id ? ` (${guard.employee_id})` : ''}
                  </option>
                ))}
              </select>
              {errors.guard_id && <p className="mt-1 text-xs text-red-600">{errors.guard_id}</p>}
            </div>
          )}

          {needsSite && (
            <div>
              <label className={LABEL_CLASS} htmlFor="guard-shift-bulk-site">
                Site
              </label>
              <select
                id="guard-shift-bulk-site"
                className={FIELD_CLASS}
                value={data.client_site_id}
                onChange={(event) => setData('client_site_id', event.target.value ? Number(event.target.value) : '')}
                disabled={processing}
              >
                <option value="">Select site</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
              {errors.client_site_id && <p className="mt-1 text-xs text-red-600">{errors.client_site_id}</p>}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={disabled}>
              {processing ? 'Running...' : 'Run action'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
