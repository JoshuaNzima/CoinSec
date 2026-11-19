import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import type { CreateIncidentFormValues } from '../incidentForm';

// ===================================================================
// Incident flag-on-guard fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The "Flag involved guard now" block, which the create payload carries and the
// edit payload does not - `IncidentService::validateStore` accepts
// `flag_guard` / `flag_reason` / `flag_details`, `::update` never reads them.
//
// The old create page cast the two free-text fields with `as string` to satisfy
// a payload typed loosely enough that `flag_guard` widened the whole object. The
// payload is typed exactly now, so the casts are gone.
// ===================================================================

export interface IncidentFlagFieldsProps {
  data: CreateIncidentFormValues;
  setData: <K extends keyof CreateIncidentFormValues>(key: K, value: CreateIncidentFormValues[K]) => void;
  errors: Partial<Record<keyof CreateIncidentFormValues, string>>;
}

export default function IncidentFlagFields({ data, setData, errors }: IncidentFlagFieldsProps) {
  return (
    <div className="space-y-2">
      <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <input
          type="checkbox"
          checked={data.flag_guard}
          onChange={(event) => setData('flag_guard', event.target.checked)}
          className="rounded border-gray-300 dark:border-gray-600"
        />
        Flag the involved guard now
      </label>

      {data.flag_guard ? (
        <div className="grid grid-cols-1 gap-3 border-l-2 border-coin-200 pl-4 dark:border-coin-800">
          <div>
            <Label htmlFor="incident-flag-reason">
              Flag Reason <span className="text-red-500">*</span>
            </Label>
            <Input
              id="incident-flag-reason"
              value={data.flag_reason}
              onChange={(event) => setData('flag_reason', event.target.value)}
              placeholder="Reason for the flag"
              className="mt-1"
            />
            {errors.flag_reason ? <p className="mt-1 text-sm text-red-500">{errors.flag_reason}</p> : null}
          </div>

          <div>
            <Label htmlFor="incident-flag-details">Flag Details</Label>
            <Textarea
              id="incident-flag-details"
              value={data.flag_details}
              onChange={(event) => setData('flag_details', event.target.value)}
              placeholder="Additional details"
              rows={3}
              className="mt-1"
            />
            {errors.flag_details ? <p className="mt-1 text-sm text-red-500">{errors.flag_details}</p> : null}
          </div>

          {!data.guard_id ? (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Link a guard above, or the flag is recorded against no one.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
