import React from 'react';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import RosterFieldError from '../RosterFieldError';
import type { RosterQuickEntryFormBinding } from '../quickEntryTypes';

// ===================================================================
// Quick entry - notes field (master Wave 3.1, Control Room cluster)
// ===================================================================
// The one field the two tabs share verbatim: both the old single body and the
// old bulk body ended with an identical textarea, two copies of the same markup
// with the same label and the same placeholder.
//
// It is one component now, and it is the field that carries the operator's
// comment for either kind of entry: `manualEntry` and `manualEntryBulk` both
// store it as the exception's or the shift's note.
// ===================================================================

export interface QuickEntryNotesFieldProps {
  form: RosterQuickEntryFormBinding;
  /** Namespace for the control id. */
  idPrefix: string;
}

export default function QuickEntryNotesField({ form, idPrefix }: QuickEntryNotesFieldProps) {
  const { data, setData, errors } = form;

  return (
    <div>
      <Label htmlFor={`${idPrefix}-notes`}>Notes (optional)</Label>
      <Textarea
        id={`${idPrefix}-notes`}
        rows={2}
        maxLength={500}
        value={data.notes}
        placeholder="Add any notes..."
        onChange={(event) => setData('notes', event.target.value)}
      />
      <RosterFieldError message={errors.notes} />
    </div>
  );
}
