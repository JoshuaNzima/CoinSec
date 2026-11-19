import React from 'react';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { statusLabel, statusOptions } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import type { IncidentFormBinding } from '../incidentForm';

// ===================================================================
// Incident status field (master Wave 3.1, Control Room cluster)
// ===================================================================
// The one field the edit form carries that the create form does not: the store
// validation pins `status` to `open` and only `update` accepts a change, so this
// belongs to the edit payload alone rather than to the shared core fields.
// ===================================================================

export interface IncidentStatusFieldProps<T extends { status: string }> {
  binding: IncidentFormBinding<T>;
  incidentMeta: IncidentTaxonomyMeta;
}

export default function IncidentStatusField<T extends { status: string }>({
  binding,
  incidentMeta,
}: IncidentStatusFieldProps<T>) {
  const { data, setData, errors } = binding;

  return (
    <div>
      <Label htmlFor="incident-status">
        Status <span className="text-red-500">*</span>
      </Label>
      <Select value={data.status} onValueChange={(value) => setData('status', value)}>
        <SelectTrigger id="incident-status" className="mt-1">
          <SelectValue placeholder="Select status" />
        </SelectTrigger>
        <SelectContent>
          {statusOptions(incidentMeta).map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {statusLabel(incidentMeta, option.value)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {errors.status ? <p className="mt-1 text-sm text-red-500">{errors.status}</p> : null}
    </div>
  );
}
