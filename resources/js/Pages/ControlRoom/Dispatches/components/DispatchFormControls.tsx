import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { DISPATCH_FIELD_CLASS, toNumericField } from '../dispatchForm';

// ===================================================================
// Dispatches form controls (master Wave 3.1, Control Room cluster)
// ===================================================================
// The three controls the create form is built from, so the form body is a list
// of fields rather than a list of inputs. Every one binds to a `number | ''`
// field, which is what an HTML select and a number box actually hold - that is
// why no `''` here needs a cast (core 1.1).
// ===================================================================

/** One selectable row: an id and the text a person reads. */
export interface FieldOption {
  id: number;
  label: string;
}

/** The error line under a field, or nothing when the field is clean. */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-red-600 dark:text-red-400">{message}</p>;
}

/** One labelled select, bound to a `number | ''` form field. */
export function DispatchSelect({
  id,
  label,
  value,
  options,
  placeholder,
  required,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: number | '';
  options: FieldOption[];
  placeholder: string;
  required?: boolean;
  error?: string;
  onChange: (value: number | '') => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className={DISPATCH_FIELD_CLASS}
        value={value === '' ? '' : String(value)}
        onChange={(event) => onChange(toNumericField(event.target.value))}
        required={required}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}

/** One labelled number input, bound to a `number | ''` form field. */
export function DispatchNumberField({
  id,
  label,
  value,
  min,
  max,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: number | '';
  min?: number;
  max?: number;
  error?: string;
  onChange: (value: number | '') => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(toNumericField(event.target.value))}
      />
      <FieldError message={error} />
    </div>
  );
}
