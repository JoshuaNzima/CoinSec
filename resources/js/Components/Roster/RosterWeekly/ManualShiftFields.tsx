import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS, toNumericField } from '@/Components/Roster/rosterFields';
import type { InertiaFormProps } from '@inertiajs/react';
import type { WeeklyShiftType, WeeklySite } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Manual shift fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The five fields a manual shift is written from - date, site, both times and
// the note - and the shape the dialog posts. They are here rather than inline so
// the dialog reads as an action: which endpoint it writes, when it refuses, and
// what it asks before deleting.
//
// The values are `number | ''` rather than the old `number | string`: every one
// of these selects is either empty or an id, and it was the `string` half that
// forced four `as any` casts on the `value`/`onChange` pairs.
// ===================================================================

/** The fields one manual shift is posted with. */
export interface ManualShiftFormValues {
  shift_id: number | '';
  guard_id: number | '';
  client_site_id: number | '';
  date: string;
  shift_type: WeeklyShiftType;
  start_time: string;
  end_time: string;
  notes: string;
}

export interface ManualShiftFieldsProps {
  form: InertiaFormProps<ManualShiftFormValues>;
  /** Every site offered in the select. */
  sites: WeeklySite[];
}

export default function ManualShiftFields({ form, sites }: ManualShiftFieldsProps) {
  const { data, setData } = form;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="weekly-shift-date">Date</Label>
          <Input
            id="weekly-shift-date"
            type="date"
            value={data.date}
            onChange={(event) => setData('date', event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="weekly-shift-site">Site</Label>
          <select
            id="weekly-shift-site"
            className={ROSTER_FIELD_CLASS}
            value={data.client_site_id === '' ? '' : String(data.client_site_id)}
            onChange={(event) => setData('client_site_id', toNumericField(event.target.value))}
          >
            <option value="">Select a site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="weekly-shift-start">Start time</Label>
          <Input
            id="weekly-shift-start"
            type="time"
            value={data.start_time}
            onChange={(event) => setData('start_time', event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="weekly-shift-end">End time</Label>
          <Input
            id="weekly-shift-end"
            type="time"
            value={data.end_time}
            onChange={(event) => setData('end_time', event.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="weekly-shift-notes">Notes</Label>
        <Input
          id="weekly-shift-notes"
          value={data.notes}
          placeholder="Optional"
          onChange={(event) => setData('notes', event.target.value)}
        />
      </div>
    </>
  );
}
