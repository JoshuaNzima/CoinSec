import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import IconMapper from '@/Components/IconMapper';
import { severityLabel, statusLabel } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';

// ===================================================================
// Incident filters (master Wave 3.1, Control Room cluster)
// ===================================================================
// The search box, the two taxonomy selects and the three utility buttons - none
// of which the old page had. It rendered every incident the controller sent with
// no way to narrow the list.
//
// Radix rejects an empty `SelectItem` value outright, so "no filter" travels as
// a sentinel that maps back to `''` before it reaches the controller.
// ===================================================================

/** Radix forbids an empty `SelectItem` value, so "no filter" travels as this. */
const ALL = 'all';

export interface IncidentFiltersBarProps {
  search: string;
  status: string;
  severity: string;
  incidentMeta: IncidentTaxonomyMeta;
  isFiltered: boolean;
  onSearchChange: (value: string) => void;
  onSelectStatus: (value: string) => void;
  onSelectSeverity: (value: string) => void;
  /** Scope the list to the current user's own reports. */
  onShowMine: () => void;
  onClear: () => void;
  onRefresh: () => void;
}

export default function IncidentFiltersBar({
  search,
  status,
  severity,
  incidentMeta,
  isFiltered,
  onSearchChange,
  onSelectStatus,
  onSelectSeverity,
  onShowMine,
  onClear,
  onRefresh,
}: IncidentFiltersBarProps) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <label
              htmlFor="incident-search"
              className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
            >
              Search incidents
            </label>
            <div className="relative">
              <IconMapper
                name="Search"
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500"
              />
              <Input
                id="incident-search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                className="pl-10"
                placeholder="Title, location or id on this page..."
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="sm:w-44">
              <label
                htmlFor="incident-status"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Status
              </label>
              <Select value={status || ALL} onValueChange={(value) => onSelectStatus(value === ALL ? '' : value)}>
                <SelectTrigger id="incident-status">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All statuses</SelectItem>
                  {incidentMeta.statuses.map((option) => (
                    <SelectItem key={option} value={option}>
                      {statusLabel(incidentMeta, option)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="sm:w-44">
              <label
                htmlFor="incident-severity"
                className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                Severity
              </label>
              <Select value={severity || ALL} onValueChange={(value) => onSelectSeverity(value === ALL ? '' : value)}>
                <SelectTrigger id="incident-severity">
                  <SelectValue placeholder="All severities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All severities</SelectItem>
                  {incidentMeta.severities.map((option) => (
                    <SelectItem key={option} value={option}>
                      {severityLabel(incidentMeta, option)}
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
