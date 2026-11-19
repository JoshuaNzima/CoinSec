import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import Select from '@/Components/Select';
import { humaniseWorkflowValue } from '@/lib/statusBadges';
import type { ManagedGuardOption, ManagedSiteOption, ShiftFilters } from '@/types/supervisor';

interface ShiftFilterBarProps {
  filters: ShiftFilters;
  guards: ManagedGuardOption[];
  sites: ManagedSiteOption[];
  statuses: string[];
  onApply: (filters: ShiftFilters) => void;
  onReset: () => void;
}

const EMPTY_FILTERS: ShiftFilters = {
  date: '',
  from: '',
  to: '',
  status: '',
  guard_id: null,
  site_id: null,
};

/**
 * Date, status, guard and site filters for the supervisor shift manager
 * (Supervisor Improvement Plan, Phase 5.1).
 *
 * Guard options are the supervisor's own pool, so a filter can never select a
 * guard whose shifts the caller is not allowed to see.
 */
export default function ShiftFilterBar({ filters, guards, sites, statuses, onApply, onReset }: ShiftFilterBarProps) {
  const [draft, setDraft] = useState<ShiftFilters>({ ...EMPTY_FILTERS, ...filters });

  // guard_id and site_id are ids on the payload, so the string a select hands
  // back is coerced here rather than at every call site.
  const update = (key: keyof ShiftFilters, value: string) => {
    setDraft((current) => ({
      ...current,
      [key]: key === 'guard_id' || key === 'site_id' ? (value === '' ? null : Number(value)) : value,
    }));
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="shift-filter-date">Date</Label>
          <Input
            id="shift-filter-date"
            type="date"
            className="mt-1"
            value={draft.date ?? ''}
            onChange={(event) => update('date', event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="shift-filter-from">From</Label>
          <Input
            id="shift-filter-from"
            type="date"
            className="mt-1"
            value={draft.from ?? ''}
            onChange={(event) => update('from', event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="shift-filter-to">To</Label>
          <Input
            id="shift-filter-to"
            type="date"
            className="mt-1"
            value={draft.to ?? ''}
            onChange={(event) => update('to', event.target.value)}
          />
        </div>

        <Select
          label="Status"
          name="status"
          value={draft.status ?? ''}
          onChange={(event) => update('status', event.target.value)}
        >
          <option value="">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {humaniseWorkflowValue(status)}
            </option>
          ))}
        </Select>

        <Select
          label="Guard"
          name="guard_id"
          value={draft.guard_id ? String(draft.guard_id) : ''}
          onChange={(event) => update('guard_id', event.target.value)}
        >
          <option value="">All guards</option>
          {guards.map((guard) => (
            <option key={guard.id} value={guard.id}>
              {guard.label}
            </option>
          ))}
        </Select>

        <Select
          label="Site"
          name="site_id"
          value={draft.site_id ? String(draft.site_id) : ''}
          onChange={(event) => update('site_id', event.target.value)}
        >
          <option value="">All sites</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setDraft({ ...EMPTY_FILTERS });
            onReset();
          }}
        >
          <IconMapper name="RefreshCw" size={14} className="mr-1.5" />
          Reset
        </Button>
        <Button type="button" onClick={() => onApply(draft)}>
          <IconMapper name="Filter" size={14} className="mr-1.5" />
          Apply filters
        </Button>
      </div>
    </div>
  );
}
