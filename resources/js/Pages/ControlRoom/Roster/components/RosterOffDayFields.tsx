import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import RosterFieldError from '@/Components/Roster/RosterFieldError';
import { ROSTER_FIELD_CLASS, toNumericField, type RosterOffDayFormBinding } from '../rosterForm';
import type { RosterGuard } from '../rosterTypes';

// ===================================================================
// Off-day fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four fields both off-day dialogs collect. The old page declared this markup
// twice, once inside `AddOffDayModal` and again inside `EditOffDayModal`, and the
// two copies had already drifted: the add form marked its select `required` and
// the edit form did not, and the edit form's reason box carried no placeholder.
// One body, one behaviour.
//
// It binds to a slice of the Inertia form rather than owning one, so each dialog
// keeps its own submit and its own endpoint (contract 3.3).
// ===================================================================

export interface RosterOffDayFieldsProps {
  form: RosterOffDayFormBinding;
  guards: RosterGuard[];
  /**
   * Namespace for the four control ids.
   *
   * The add and the edit dialog are mounted at the same time - each renders
   * closed when it is not in use - so a shared id would appear twice in the same
   * document and every `<Label htmlFor>` would resolve to whichever copy the
   * browser found first. The prefix keeps a label pointing at its own control.
   */
  idPrefix: string;
}

export default function RosterOffDayFields({ form, guards, idPrefix }: RosterOffDayFieldsProps) {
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${idPrefix}-start`}>Start date</Label>
          <Input
            id={`${idPrefix}-start`}
            type="date"
            required
            value={data.start_date}
            onChange={(event) => setData('start_date', event.target.value)}
          />
          <RosterFieldError message={errors.start_date} />
        </div>
        <div>
          <Label htmlFor={`${idPrefix}-end`}>End date</Label>
          <Input
            id={`${idPrefix}-end`}
            type="date"
            value={data.end_date}
            onChange={(event) => setData('end_date', event.target.value)}
          />
          <RosterFieldError message={errors.end_date} />
        </div>
      </div>

      <div>
        <Label htmlFor={`${idPrefix}-reason`}>Reason</Label>
        <Input
          id={`${idPrefix}-reason`}
          value={data.reason}
          placeholder="Optional"
          onChange={(event) => setData('reason', event.target.value)}
        />
        <RosterFieldError message={errors.reason} />
      </div>
    </div>
  );
}
