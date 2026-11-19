import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import IconMapper from '@/Components/IconMapper';
import { FLAG_TARGET_TYPES, type FlagStatus } from '../flagTypes';
import { flagStatusLabel } from '../flagDisplay';

// ===================================================================
// Flags filters (master Wave 3.1, Control Room cluster)
// ===================================================================
// The search box, the two selects and the three utility buttons - all of it
// inline markup in the old page body.
//
// Two defects the old selects carried are gone here. They used
// `<SelectItem value="">`, which Radix rejects outright (an item value may not
// be the empty string), so opening either select threw; the unfiltered option
// is now a sentinel that maps back to `''` before it reaches the controller.
// And the type select posted `type=guard`, which the controller never read, so
// choosing Guard changed nothing - the controller now filters on it.
// ===================================================================

/** Radix forbids an empty `SelectItem` value, so "no filter" travels as this. */
const ALL = 'all';

export interface FlagFiltersBarProps {
  search: string;
  status: string;
  type: string;
  statuses: FlagStatus[];
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSelectStatus: (value: string) => void;
  onSelectType: (value: string) => void;
  /** Scope the list to the current user's own reports. */
  onShowMine: () => void;
  onClear: () => void;
  onRefresh: () => void;
}

export default function FlagFiltersBar({
  search,
  status,
  type,
  statuses,
  isFiltered,
  onSearchChange,
  onSelectStatus,
  onSelectType,
  onShowMine,
  onClear,
  onRefresh,
}: FlagFiltersBarProps) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label htmlFor="flag-search" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
              Search flags
            </label>
            <div className="relative">
              <IconMapper
                name="Search"
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
              />
              <Input
                id="flag-search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                className="pl-10"
                placeholder="Reason, id or target on this page..."
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="sm:w-44">
              <label htmlFor="flag-status" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Status
              </label>
              <Select value={status || ALL} onValueChange={(value) => onSelectStatus(value === ALL ? '' : value)}>
                <SelectTrigger id="flag-status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {statuses.map((option) => (
                    <SelectItem key={option} value={option}>
                      {flagStatusLabel(option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:w-40">
              <label htmlFor="flag-type" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Target
              </label>
              <Select value={type || ALL} onValueChange={(value) => onSelectType(value === ALL ? '' : value)}>
                <SelectTrigger id="flag-type">
                  <SelectValue placeholder="All targets" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All targets</SelectItem>
                  {FLAG_TARGET_TYPES.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={onShowMine} className="gap-1">
            <IconMapper name="User" size={16} />
            My Reports
          </Button>
          <Button variant="outline" size="sm" onClick={onRefresh} className="gap-1">
            <IconMapper name="RefreshCw" size={16} />
            Refresh
          </Button>
          {isFiltered && (
            <Button variant="ghost" size="sm" onClick={onClear} className="gap-1 text-gray-600 dark:text-gray-300">
              <IconMapper name="X" size={16} />
              Clear filters
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
