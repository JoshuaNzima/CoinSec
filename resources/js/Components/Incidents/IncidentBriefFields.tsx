import React from 'react';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import InputError from '@/Components/InputError';
import { INCIDENT_BRIEF_FIELDS, type IncidentBriefFieldKey } from '@/lib/incidentBriefFields';

interface IncidentBriefFieldsProps {
  fields: IncidentBriefFieldKey[];
  values: Partial<Record<IncidentBriefFieldKey, string>>;
  errors?: Partial<Record<IncidentBriefFieldKey, string>>;
  onChange: (field: IncidentBriefFieldKey, value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * The narrative brief textareas, shared by the log, escalate and resolve
 * actions so all three render identical field styling.
 *
 * Which fields appear is the caller's choice (INCIDENT_BRIEF_FIELDS_BY_ACTION
 * holds the canonical sets); this component only renders them.
 */
export default function IncidentBriefFields({
  fields,
  values,
  errors,
  onChange,
  disabled = false,
  className = '',
}: IncidentBriefFieldsProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {fields.map((key) => {
        const field = INCIDENT_BRIEF_FIELDS[key];

        return (
          <div key={key}>
            <Label htmlFor={`brief-${key}`}>
              {field.label}
              {field.required ? <span className="ml-1 text-red-500">*</span> : null}
            </Label>
            <Textarea
              id={`brief-${key}`}
              name={key}
              value={values[key] ?? ''}
              onChange={(event) => onChange(key, event.target.value)}
              placeholder={field.placeholder}
              rows={field.rows}
              disabled={disabled}
              className="mt-1"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{field.hint}</p>
            <InputError message={errors?.[key]} className="mt-1" />
          </div>
        );
      })}
    </div>
  );
}
