import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import IconMapper from '@/Components/IconMapper';

// ===================================================================
// Client filters (master Wave 3.1, Control Room cluster)
// ===================================================================
// The search box, the Apply/Clear pair and the three status tabs - all of it
// inline markup in the old page body. The tabs apply immediately (they read as
// navigation); the search box waits for Apply.
// ===================================================================

/** The two status tabs, plus the unfiltered one. */
const STATUS_TABS: ReadonlyArray<{ value: string; label: string }> = [
  { value: '', label: 'All Clients' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function tabClass(isActive: boolean): string {
  return `shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
    isActive
      ? 'border-coin-600 text-coin-700 dark:border-coin-400 dark:text-coin-400'
      : 'border-transparent text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
  }`;
}

export interface ClientFiltersBarProps {
  search: string;
  status: string;
  onSearchChange: (value: string) => void;
  /** Reload the list with the pending search and status. */
  onApply: () => void;
  /** Drop both filters and reload the unfiltered list. */
  onReset: () => void;
  /** Select a tab: set the status and reload at once. */
  onSelectStatus: (value: string) => void;
}

export default function ClientFiltersBar({
  search,
  status,
  onSearchChange,
  onApply,
  onReset,
  onSelectStatus,
}: ClientFiltersBarProps) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label
              htmlFor="client-search"
              className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
            >
              Search Clients
            </label>
            <div className="relative">
              <IconMapper
                name="Search"
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
              />
              <Input
                id="client-search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') onApply();
                }}
                className="pl-10"
                placeholder="Search by name..."
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={onApply} className="gap-1">
              <IconMapper name="Search" size={16} />
              Search
            </Button>
            <Button variant="outline" onClick={onReset} className="gap-1">
              <IconMapper name="X" size={16} />
              Clear
            </Button>
          </div>
        </div>

        <div className="-mb-px flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
          {STATUS_TABS.map((tab) => (
            <button key={tab.value || 'all'} type="button" className={tabClass(status === tab.value)} onClick={() => onSelectStatus(tab.value)}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
