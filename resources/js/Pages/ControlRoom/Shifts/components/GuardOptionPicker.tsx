import React, { useEffect, useState } from 'react';
import type { PatternGuardOption } from '../patternTypes';

const MAX_VISIBLE_OPTIONS = 50;

interface GuardOptionPickerProps {
  id: string;
  label: string;
  options: PatternGuardOption[];
  value: number | '';
  onChange: (value: number | '') => void;
  disabled?: boolean;
}

export default function GuardOptionPicker({
  id,
  label,
  options,
  value,
  onChange,
  disabled = false,
}: GuardOptionPickerProps) {
  const [search, setSearch] = useState('');
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const matchingOptions = options.filter((option) =>
    `${option.name} ${option.employee_id ?? ''}`.toLocaleLowerCase().includes(normalizedSearch),
  );
  const visibleOptions = matchingOptions.slice(0, MAX_VISIBLE_OPTIONS);
  const selectedOption = options.find((option) => option.id === value);

  if (selectedOption && !visibleOptions.some((option) => option.id === selectedOption.id)) {
    visibleOptions.unshift(selectedOption);
  }

  useEffect(() => {
    setSearch('');
  }, [value]);

  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-search`} className="block text-sm font-medium text-gray-900 dark:text-gray-100">
        {label}
      </label>
      <input
        id={`${id}-search`}
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={`Search ${label.toLocaleLowerCase()} by name or employee ID`}
        disabled={disabled}
        autoComplete="off"
        className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
      />
      <select
        id={id}
        required
        value={value}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : '')}
        disabled={disabled}
        className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
      >
        <option value="">Select a guard</option>
        {visibleOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}{option.employee_id ? ` (${option.employee_id})` : ''}
          </option>
        ))}
        {visibleOptions.length === 0 && <option value="" disabled>No matching guards</option>}
      </select>
      <p className="text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
        {matchingOptions.length > MAX_VISIBLE_OPTIONS
          ? `Showing ${MAX_VISIBLE_OPTIONS} of ${matchingOptions.length} matches. Refine your search.`
          : `${matchingOptions.length} matching guard${matchingOptions.length === 1 ? '' : 's'}.`}
      </p>
    </div>
  );
}
