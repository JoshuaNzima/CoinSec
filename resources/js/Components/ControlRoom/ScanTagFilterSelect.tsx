import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';

export interface ScanTagFilterSelectOption {
  value: string;
  label: string;
}

interface ScanTagFilterSelectProps {
  /** The field name, shown above the control. */
  label: string;
  /** The current selection, as a string; '' means "no filter". */
  value: string;
  /** The option that clears the filter, e.g. "All sites". */
  placeholder: string;
  options: ScanTagFilterSelectOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * A labelled selector with a real "no filter" option.
 *
 * The cleared state is an actual option rather than a placeholder, so it can
 * be chosen again after a filter has been applied - which is exactly what the
 * page-derived dropdowns this replaces could not do.
 */
export function ScanTagFilterSelect({
  label,
  value,
  placeholder,
  options,
  onChange,
  disabled = false,
  className = '',
}: ScanTagFilterSelectProps) {
  return (
    <div className={`min-w-0 ${className}`}>
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} title={label} className={disabled ? 'opacity-60' : ''}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="">{placeholder}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default ScanTagFilterSelect;
