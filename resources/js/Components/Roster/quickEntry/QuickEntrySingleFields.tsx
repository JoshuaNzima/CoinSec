import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import RosterFieldError from '../RosterFieldError';
import { ROSTER_FIELD_CLASS, toNumericField } from '../rosterFields';
import type { RosterQuickEntryFormBinding, RosterQuickEntryGuard } from '../quickEntryTypes';

// ===================================================================
// Quick entry - single-tab fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The guard and the date. Both were inline in the old body, on a raw `<select>`
// and a raw `<input>` that wore the modal's own hand-written border classes
// rather than the cluster's field style, so the single tab's controls did not
// match the bulk tab's or the off-day dialogs' beside them.
//
// They bind to the shared form, so the guard the operator picks survives a
// switch to the bulk tab and back.
// ===================================================================

export interface QuickEntrySingleFieldsProps {
  form: RosterQuickEntryFormBinding;
  guards: RosterQuickEntryGuard[];
  /** Namespace for the two control ids. */
  idPrefix: string;
}

export default function QuickEntrySingleFields({ form, guards, idPrefix }: QuickEntrySingleFieldsProps) {
  const { data, setData, errors } = form;

  return (
    <div className="grid gap-4">
      <div>
        <Label htmlFor={`${idPrefix}-guard`}>Guard</Label>
        <select
          id={`${idPrefix}-guard`}
          required
          className={ROSTER_FIELD_CLASS}
          value={data.guard_id === '' ? '' : String(data.guard_id)}
          onChange={(event) => setData('guard_id', toNumericField(event.target.value))}
        >
          <option value="">Select guard</option>
          {guards.map((guard) => (
            <option key={guard.id} value={guard.id}>
              {guard.name}
              {guard.employee_id ? ` (${guard.employee_id})` : ''}
            </option>
          ))}
        </select>
        <RosterFieldError message={errors.guard_id} />
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-date`}>Date</Label>
        <Input
          id={`${idPrefix}-date`}
          type="date"
          required
          value={data.date}
          onChange={(event) => setData('date', event.target.value)}
        />
        <RosterFieldError message={errors.date} />
      </div>
    </div>
  );
}
