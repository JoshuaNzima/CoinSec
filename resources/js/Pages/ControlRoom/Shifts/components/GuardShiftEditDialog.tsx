import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { GuardShiftEditFormData, GuardShiftRow, ShiftGuardOption, ShiftSiteOption } from '../../types';
import { formatShiftDate, guardShiftGuard, guardShiftSite, isGuardShiftLocked } from '../shiftDisplay';
import { shiftRoutes } from '../shiftRoutes';

const FIELD_CLASS =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-gray-900 dark:text-gray-100';

/**
 * Reassign one rostered guard shift's guard and site.
 *
 * Only the two relations and the note are editable: a shift's date and hours
 * come from the pattern the roster was built against, so editing them here
 * would put the roster and its pattern out of step. A shift that is already
 * under way or done is locked, and the dialog says so rather than letting the
 * save fail server-side.
 */
export default function GuardShiftEditDialog({
  open,
  onClose,
  shift,
  guards,
  sites,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** The rostered shift being reassigned, or null when nothing is open. */
  shift: GuardShiftRow | null;
  guards: ShiftGuardOption[];
  sites: ShiftSiteOption[];
  /** Called after a successful save so the page can refresh the roster. */
  onSaved: () => void;
}) {
  const { data, setData, put, processing, errors, clearErrors } = useForm<GuardShiftEditFormData>({
    guard_id: '',
    client_site_id: '',
    notes: '',
  });

  const locked = isGuardShiftLocked(shift?.status);

  useEffect(() => {
    if (!open) return;
    clearErrors();
    setData({
      guard_id: shift?.guard_id ?? '',
      client_site_id: shift?.client_site_id ?? '',
      notes: shift?.notes ?? '',
    });
    // Reseed only when a different shift is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shift?.id]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!shift) return;
    put(shiftRoutes.guardShiftUpdate(shift.id), {
      preserveScroll: true,
      onSuccess: () => onSaved(),
    });
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Pencil" size={20} className="text-coin-600 dark:text-coin-400" />
          Reassign guard shift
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
        {shift && (
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
            {guardShiftGuard(shift).name} · {guardShiftSite(shift).name} · {formatShiftDate(shift.date)}
          </p>
        )}

        {locked && (
          <p className="mb-3 flex items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            <IconMapper name="Lock" size={16} />
            This shift is underway or done, so it can no longer be changed.
          </p>
        )}

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className={LABEL_CLASS} htmlFor="guard-shift-guard">
              Guard
            </label>
            <select
              id="guard-shift-guard"
              className={FIELD_CLASS}
              value={data.guard_id}
              onChange={(event) => setData('guard_id', event.target.value ? Number(event.target.value) : '')}
              disabled={processing || locked}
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

          <div>
            <label className={LABEL_CLASS} htmlFor="guard-shift-site">
              Site
            </label>
            <select
              id="guard-shift-site"
              className={FIELD_CLASS}
              value={data.client_site_id}
              onChange={(event) => setData('client_site_id', event.target.value ? Number(event.target.value) : '')}
              disabled={processing || locked}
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

          <div>
            <label className={LABEL_CLASS} htmlFor="guard-shift-notes">
              Notes
            </label>
            <textarea
              id="guard-shift-notes"
              rows={3}
              className={FIELD_CLASS}
              value={data.notes}
              onChange={(event) => setData('notes', event.target.value)}
              disabled={processing || locked}
            />
            {errors.notes && <p className="mt-1 text-xs text-red-600">{errors.notes}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || locked || !data.guard_id || !data.client_site_id}>
              {processing ? 'Saving...' : 'Save changes'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
