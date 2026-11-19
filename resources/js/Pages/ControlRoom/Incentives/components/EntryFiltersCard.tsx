import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import IconMapper from '@/Components/IconMapper';
import { applyEntryFilters, clearEntryFilters } from '../incentiveFilters';
import type { EntryServerFilters, IncentiveStatus, IncentiveTypeOption } from '../incentiveTypes';

// ===================================================================
// Entries filter card (master Wave 3.1, Control Room)
// ===================================================================
// The four controls the old page rendered inline. Every change used to set
// `window.location.href` from `window.location.search`, which reloaded the
// whole document; `applyEntryFilters` sends an Inertia visit instead, so the
// list re-renders in place with scroll kept.
//
// The date inputs also fired on every keystroke of a typed date, so an operator
// entering 2026-03-01 issued up to nine requests. They now stage a value and
// send it on change *completion*, which is what `applyEntryFilters` is called
// on: `onBlur` for a typed date, `onChange` for the picker (a picker sets the
// whole value at once).
// ===================================================================

interface Props {
  filters: EntryServerFilters;
  types: IncentiveTypeOption[];
  statuses: IncentiveStatus[];
}

export default function EntryFiltersCard({ filters, types, statuses }: Props) {
  const hasAnyFilter =
    (filters.status && filters.status !== 'all') ||
    filters.type_id !== null ||
    Boolean(filters.period_start) ||
    Boolean(filters.period_end);

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="flex-1">
            <label htmlFor="entry-status" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Status
            </label>
            <Select
              value={filters.status || 'all'}
              onValueChange={(value) => applyEntryFilters(filters, { status: value })}
            >
              <SelectTrigger id="entry-status" className="mt-1">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {statuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <label htmlFor="entry-type" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Incentive type
            </label>
            <Select
              value={filters.type_id !== null ? String(filters.type_id) : 'all'}
              onValueChange={(value) => applyEntryFilters(filters, { type_id: value === 'all' ? null : value })}
            >
              <SelectTrigger id="entry-type" className="mt-1">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {types.map((type) => (
                  <SelectItem key={type.id} value={String(type.id)}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex-1">
            <label htmlFor="entry-period-start" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Period start
            </label>
            <Input
              id="entry-period-start"
              type="date"
              defaultValue={filters.period_start ?? ''}
              onChange={(event) => {
                if (event.target.value) applyEntryFilters(filters, { period_start: event.target.value });
              }}
              onBlur={(event) => {
                if (!event.target.value) applyEntryFilters(filters, { period_start: null });
              }}
              className="mt-1"
            />
          </div>

          <div className="flex-1">
            <label htmlFor="entry-period-end" className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Period end
            </label>
            <Input
              id="entry-period-end"
              type="date"
              defaultValue={filters.period_end ?? ''}
              onChange={(event) => {
                if (event.target.value) applyEntryFilters(filters, { period_end: event.target.value });
              }}
              onBlur={(event) => {
                if (!event.target.value) applyEntryFilters(filters, { period_end: null });
              }}
              className="mt-1"
            />
          </div>

          <div className="flex items-end">
            <Button variant="outline" onClick={clearEntryFilters} disabled={!hasAnyFilter}>
              <IconMapper name="x" size={16} className="mr-2" />
              Clear
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
