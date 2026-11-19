import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { severityLabel, severityOptions, typeLabel, typeOptions } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import type { IncidentFormBinding } from '../incidentForm';

// ===================================================================
// Incident core fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// Title, type, severity, location and description - the five fields the create
// form and the edit form both carry. The old cluster declared them twice in two
// different styles, one with a native `<select>` and one with the shared Radix
// `Select`, so the same choice rendered differently depending on which screen
// the operator was on.
//
// Generic over the payload, so the create dialog and the edit page bind their
// own form object and `setData` stays key-checked at each call site.
// ===================================================================

/** The keys both the create and the edit payload carry. */
export interface IncidentCoreValues {
  title: string;
  type: string;
  severity: string;
  location: string;
  description: string;
}

export interface IncidentCoreFieldsProps<T extends IncidentCoreValues> {
  binding: IncidentFormBinding<T>;
  incidentMeta: IncidentTaxonomyMeta;
}

export default function IncidentCoreFields<T extends IncidentCoreValues>({
  binding,
  incidentMeta,
}: IncidentCoreFieldsProps<T>) {
  const { data, setData, errors } = binding;
  const types = typeOptions(incidentMeta);
  const severities = severityOptions(incidentMeta);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="incident-title">
          Incident Title <span className="text-red-500">*</span>
        </Label>
        <Input
          id="incident-title"
          value={data.title}
          onChange={(event) => setData('title', event.target.value)}
          placeholder="Enter incident title"
          className="mt-1"
        />
        {errors.title ? <p className="mt-1 text-sm text-red-500">{errors.title}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="incident-type">
            Incident Type <span className="text-red-500">*</span>
          </Label>
          <Select value={data.type} onValueChange={(value) => setData('type', value)}>
            <SelectTrigger id="incident-type" className="mt-1">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {types.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {typeLabel(incidentMeta, option.value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.type ? <p className="mt-1 text-sm text-red-500">{errors.type}</p> : null}
        </div>

        <div>
          <Label htmlFor="incident-severity">
            Severity <span className="text-red-500">*</span>
          </Label>
          <Select value={data.severity} onValueChange={(value) => setData('severity', value)}>
            <SelectTrigger id="incident-severity" className="mt-1">
              <SelectValue placeholder="Select severity" />
            </SelectTrigger>
            <SelectContent>
              {severities.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {severityLabel(incidentMeta, option.value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.severity ? <p className="mt-1 text-sm text-red-500">{errors.severity}</p> : null}
        </div>
      </div>

      <div>
        <Label htmlFor="incident-location">
          Location <span className="text-red-500">*</span>
        </Label>
        <Input
          id="incident-location"
          value={data.location}
          onChange={(event) => setData('location', event.target.value)}
          placeholder="Enter incident location"
          className="mt-1"
        />
        {errors.location ? <p className="mt-1 text-sm text-red-500">{errors.location}</p> : null}
      </div>

      <div>
        <Label htmlFor="incident-description">
          Description <span className="text-red-500">*</span>
        </Label>
        <Textarea
          id="incident-description"
          value={data.description}
          onChange={(event) => setData('description', event.target.value)}
          placeholder="Provide a detailed description of the incident"
          rows={4}
          className="mt-1"
        />
        {errors.description ? <p className="mt-1 text-sm text-red-500">{errors.description}</p> : null}
      </div>
    </div>
  );
}
