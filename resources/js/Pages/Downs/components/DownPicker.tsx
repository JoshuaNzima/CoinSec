import React from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';

/** One selectable result in a picker. */
export interface PickerOption {
  id: number;
  /** The bold first line of the row. */
  primary: string;
  /** The muted second line of the row, where the picker has one. */
  secondary?: string;
}

/**
 * A label, a search box, a result list and the current selection.
 *
 * The three report forms each search for a site and (sometimes) a guard, and
 * the original page carried three near-identical copies of the block. The
 * forms differ only in where the results come from - a fetch against a search
 * endpoint, or a local filter over a list the controller already sent - so the
 * search itself is injected through `onSearch` and the picker stays dumb.
 */
export default function DownPicker({
  id,
  label,
  placeholder,
  search,
  onSearchChange,
  onSearch,
  options,
  loading = false,
  selectedLabel,
  onSelect,
  emptyLabel = 'No results',
}: {
  id: string;
  label: string;
  placeholder: string;
  search: string;
  onSearchChange: (value: string) => void;
  /** Omitted when the caller filters a list it already has. */
  onSearch?: () => void;
  options: PickerOption[];
  loading?: boolean;
  selectedLabel: string;
  onSelect: (option: PickerOption) => void;
  emptyLabel?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>

      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          value={search}
          placeholder={placeholder}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && onSearch) {
              event.preventDefault();
              onSearch();
            }
          }}
        />
        {onSearch && (
          <Button type="button" variant="outline" onClick={onSearch} disabled={loading}>
            {loading ? '...' : 'Search'}
          </Button>
        )}
      </div>

      {selectedLabel && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Selected: <span className="font-medium text-gray-800 dark:text-gray-200">{selectedLabel}</span>
        </p>
      )}

      {options.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelect(option)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <div className="font-medium text-gray-900 dark:text-gray-100">{option.primary}</div>
              {option.secondary && <div className="text-xs text-gray-500 dark:text-gray-400">{option.secondary}</div>}
            </button>
          ))}
        </div>
      )}

      {options.length === 0 && search.trim().length > 0 && !loading && (
        <p className="text-xs text-gray-500 dark:text-gray-400">{emptyLabel}</p>
      )}
    </div>
  );
}
