import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { GuardShiftCancelFormData, GuardShiftRow } from '../../types';
import { formatShiftDate, guardShiftGuard, guardShiftSite, isGuardShiftLocked } from '../shiftDisplay';
import { shiftRoutes } from '../shiftRoutes';

const FIELD_CLASS =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

/**
 * Cancel one rostered guard shift.
 *
 * A cancellation always carries a reason - it is what the roster and the
 * attendance history report afterwards - so the submit button stays disabled
 * until one is typed. A shift already under way or done cannot be cancelled,
 * and the dialog says so up front.
 */
export default function GuardShiftCancelDialog({
  open,
  onClose,
  shift,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** The rostered shift being cancelled, or null when nothing is open. */
  shift: GuardShiftRow | null;
  /** Called after a successful cancellation so the page can refresh the roster. */
  onSaved: () => void;
}) {
  const { data, setData, post, processing, errors, reset } = useForm<GuardShiftCancelFormData>({ reason: '' });

  const locked = isGuardShiftLocked(shift?.status);

  useEffect(() => {
    if (!open) return;
    reset();
    // Reseed only when a different shift is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shift?.id]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!shift) return;
    post(shiftRoutes.guardShiftCancel(shift.id), {
      preserveScroll: true,
      onSuccess: () => onSaved(),
    });
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="X" size={20} className="text-red-600 dark:text-red-400" />
          Cancel guard shift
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
            This shift is underway or done, so it can no longer be cancelled.
          </p>
        )}

        <form className="space-y-4" onSubmit={submit}>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="guard-shift-reason">
              Reason
            </label>
            <textarea
              id="guard-shift-reason"
              rows={3}
              className={FIELD_CLASS}
              value={data.reason}
              onChange={(event) => setData('reason', event.target.value)}
              disabled={processing || locked}
              placeholder="Why is this shift being cancelled?"
            />
            {errors.reason && <p className="mt-1 text-xs text-red-600">{errors.reason}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} disabled={processing}>
              Keep shift
            </Button>
            <Button type="submit" variant="destructive" disabled={processing || locked || data.reason.trim() === ''}>
              {processing ? 'Cancelling...' : 'Cancel shift'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
