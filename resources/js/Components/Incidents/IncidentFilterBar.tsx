import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import Select from '@/Components/Select';
import { severityOptions, statusOptions, typeOptions } from '@/lib/incidentTaxonomy';
import type { IncidentFilters } from '@/types/supervisor';
import type { IncidentTaxonomyMeta } from '@/types/incidents';

interface IncidentFilterBarProps {
  meta: IncidentTaxonomyMeta;
  filters: IncidentFilters;
  onApply: (filters: IncidentFilters) => void;
  onReset: () => void;
}

const EMPTY_FILTERS: IncidentFilters = {
  status: '',
  severity: '',
  type: '',
  from: '',
  to: '',
};

/**
 * Status / severity / type / date-range filter bar for the supervisor incident
 * list. Holds the draft locally and hands the whole set up on apply, so one
 * request is made per filter change rather than one per keystroke.
 */
export default function IncidentFilterBar({ meta, filters, onApply, onReset }: IncidentFilterBarProps) {
  const [draft, setDraft] = useState<IncidentFilters>({ ...EMPTY_FILTERS, ...filters });

  const update = (key: keyof IncidentFilters, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select
          label="Status"
          name="status"
          value={draft.status ?? ''}
          onChange={(event) => update('status', event.target.value)}
        >
          <option value="">All statuses</option>
          {statusOptions(meta).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <Select
          label="Severity"
          name="severity"
          value={draft.severity ?? ''}
          onChange={(event) => update('severity', event.target.value)}
        >
          <option value="">All severities</option>
          {severityOptions(meta).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <Select
          label="Type"
          name="type"
          value={draft.type ?? ''}
          onChange={(event) => update('type', event.target.value)}
        >
          <option value="">All types</option>
          {typeOptions(meta).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <div>
          <Label htmlFor="incident-filter-from">From</Label>
          <Input
            id="incident-filter-from"
            type="date"
            className="mt-1"
            value={draft.from ?? ''}
            onChange={(event) => update('from', event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="incident-filter-to">To</Label>
          <Input
            id="incident-filter-to"
            type="date"
            className="mt-1"
            value={draft.to ?? ''}
            onChange={(event) => update('to', event.target.value)}
          />
        </div>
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
