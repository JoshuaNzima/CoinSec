import React from 'react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { GuardShiftRow } from '../../types';
import {
  formatShiftClock,
  formatShiftDate,
  guardShiftGuard,
  guardShiftGuardType,
  guardShiftSite,
  guardShiftStatusLabel,
  guardTypeLabel,
} from '../shiftDisplay';

/**
 * One rostered guard shift, in full.
 *
 * The row the roster list already holds carries every field this dialog shows,
 * so nothing is fetched on open: the list row is the detail. That keeps the two
 * in step - a shift that reads "cancelled" in the list cannot read "scheduled"
 * here because it is the same object.
 */
export default function GuardShiftViewDialog({
  open,
  onClose,
  shift,
}: {
  open: boolean;
  onClose: () => void;
  /** The rostered shift to show, or null when nothing is open. */
  shift: GuardShiftRow | null;
}) {
  const guard = shift ? guardShiftGuard(shift) : null;
  const site = shift ? guardShiftSite(shift) : null;
  const guardType = shift ? guardShiftGuardType(shift) : null;

  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Calendar" size={20} className="text-coin-600 dark:text-coin-400" />
          Guard shift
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

      <div className="space-y-3 bg-white px-6 py-4 dark:bg-gray-900">
        {!shift ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">No shift selected.</p>
        ) : (
          <>
            <Detail label="Guard">{guard?.name ?? 'Unassigned'}</Detail>
            <Detail label="Site">{site?.name ?? 'No site'}</Detail>
            <Detail label="Date">{formatShiftDate(shift.date) || '—'}</Detail>
            <Detail label="Time">
              {formatShiftClock(shift.start_time)} - {formatShiftClock(shift.end_time)}
            </Detail>
            <Detail label="Shift type">{shift.shift_type ?? '—'}</Detail>
            {guardType && <Detail label="Guard type">{guardTypeLabel(guardType)}</Detail>}
            <Detail label="Status">
              <span className="capitalize">{guardShiftStatusLabel(shift.status)}</span>
            </Detail>
            {shift.reason_for_cancellation && (
              <Detail label="Cancellation reason">{shift.reason_for_cancellation}</Detail>
            )}
            {shift.notes && <Detail label="Notes">{shift.notes}</Detail>}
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

/** One labelled value in the detail list. */
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-sm">
      <span className="text-gray-500 dark:text-gray-400">{label}:</span>{' '}
      <span className="text-gray-900 dark:text-gray-100">{children}</span>
    </div>
  );
}
