import React from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import IconMapper from '@/Components/IconMapper';
import type { JsonSearchController } from '../useJsonSearch';

// ===================================================================
// Incident entity picker (master Wave 3.1, Control Room cluster)
// ===================================================================
// The search-and-choose control behind both "Link Site" and "Link Guard". The
// old create form carried two copies of this markup - search box, Search
// button, selected summary, scrolling result list - and the detail page and the
// edit page carried three more between them, so the five drifted (two of them
// never showed a "no results" distinction from "not searched yet").
//
// Generic over the item so one component serves both endpoints; the caller
// supplies the two lines each result row shows.
// ===================================================================

export interface EntityPickerProps<T> {
  /** The input's id, so the field's label points at it. */
  id: string;
  label: string;
  placeholder: string;
  search: JsonSearchController<T>;
  /** The primary line of a result row. */
  primary: (item: T) => string;
  /** An optional second line of a result row. */
  secondary?: (item: T) => string;
}

export default function EntityPicker<T>({
  id,
  label,
  placeholder,
  search,
  primary,
  secondary,
}: EntityPickerProps<T>) {
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void search.search();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Label htmlFor={id}>{label}</Label>
          <Input
            id={id}
            value={search.term}
            onChange={(event) => search.setTerm(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="mt-1"
          />
        </div>
        <Button type="button" onClick={() => void search.search()} variant="outline" className="h-9">
          {search.loading ? 'Loading\u2026' : 'Search'}
        </Button>
      </div>

      {search.selectedName ? (
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <IconMapper name="Check" size={14} className="text-emerald-600 dark:text-emerald-400" />
          <span>
            Selected: <span className="font-medium text-gray-800 dark:text-gray-200">{search.selectedName}</span>
          </span>
        </div>
      ) : null}

      <div className="max-h-40 overflow-y-auto rounded border border-gray-200 dark:border-gray-700">
        {search.results.length === 0 ? (
          <div className="p-2 text-sm text-gray-500 dark:text-gray-400">
            {search.loading ? 'Loading\u2026' : search.hasSearched ? 'No matches found' : 'Search to see options'}
          </div>
        ) : (
          <ul>
            {search.results.map((item, index) => (
              <li key={index}>
                <button
                  type="button"
                  onClick={() => search.select(item)}
                  className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{primary(item)}</div>
                  {secondary ? <div className="text-xs text-gray-500 dark:text-gray-400">{secondary(item)}</div> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
