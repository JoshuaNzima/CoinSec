import React from 'react';
import { Label } from '@/Components/ui/label';
import { DOWN_TYPE_OPTIONS } from './downStatusTone';
import type { DownType } from '../types';

/**
 * The report forms' "Type" field: a label and a single native `select`.
 *
 * It exists as its own component because both report forms carry the field and
 * the options must not drift between them - `DOWN_TYPE_OPTIONS` holds the list,
 * and this holds the one markup that renders it.
 *
 * It is a native `select` rather than `Components/ui/select`: that primitive is
 * a controlled wrapper whose options register through `SelectItem` children, so
 * an `<option>` list inside it renders an empty dropdown. A three-option enum
 * is exactly the case the native element handles, and `Attendance`'s action
 * dialog renders its own the same way.
 */
export default function DownTypeField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: DownType;
  onChange: (value: DownType) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Type</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as DownType)}
        className="block w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm shadow-black/5 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none"
      >
        {DOWN_TYPE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
