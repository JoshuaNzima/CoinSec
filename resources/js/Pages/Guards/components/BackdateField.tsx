import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

/** The server rule for a backdated check-in: the reason must be descriptive. */
export const BACKDATE_REASON_MIN_LENGTH = 10;

interface BackdateFieldProps {
  backdate: boolean;
  onBackdateChange: (backdate: boolean) => void;
  reason: string;
  onReasonChange: (reason: string) => void;
}

/**
 * The "mark for yesterday" toggle plus its required reason.
 *
 * Backdating writes an attendance row for a past date, so the controller
 * rejects a reason shorter than {@link BACKDATE_REASON_MIN_LENGTH}. The
 * input mirrors that rule rather than letting the round-trip be the only
 * guard (design contract rule 7.1.4).
 */
export default function BackdateField({ backdate, onBackdateChange, reason, onReasonChange }: BackdateFieldProps) {
  const tooShort = reason.length > 0 && reason.length < BACKDATE_REASON_MIN_LENGTH;

  return (
    <div className="space-y-2">
      <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
        <input
          type="checkbox"
          checked={backdate}
          onChange={(event) => onBackdateChange(event.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-coin-700 focus:ring-coin-500 dark:border-gray-700"
        />
        <span>Mark for yesterday (backdate)</span>
      </label>

      {backdate ? (
        <div className="space-y-1.5">
          <Label htmlFor="backdate-reason">Reason for the backdate *</Label>
          <Input
            id="backdate-reason"
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            placeholder={`At least ${BACKDATE_REASON_MIN_LENGTH} characters...`}
            aria-invalid={tooShort}
            className={tooShort ? 'border-red-500' : ''}
          />
          {tooShort ? (
            <p className="text-xs text-red-600 dark:text-red-400">
              Please provide at least {BACKDATE_REASON_MIN_LENGTH} characters.
            </p>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Recorded on the attendance row so the backdate can be audited.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
