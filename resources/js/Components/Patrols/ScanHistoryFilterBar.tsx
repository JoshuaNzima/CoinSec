import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import Select from '@/Components/Select';
import type { PatrolFilters, ScannedCheckpointOption, ScannedSiteOption } from '@/types/supervisor';

interface ScanHistoryFilterBarProps {
  filters: PatrolFilters;
  sites: ScannedSiteOption[];
  checkpoints: ScannedCheckpointOption[];
  verificationOptions: string[];
  onApply: (filters: PatrolFilters) => void;
  onReset: () => void;
}

const EMPTY_FILTERS: PatrolFilters = {
  from: '',
  to: '',
  site: null,
  checkpoint: null,
  location_verified: '',
};

/** `verified` reads better than the raw filter value in the dropdown. */
function verificationLabel(value: string): string {
  return value === 'verified' ? 'Verified only' : 'Unverified only';
}

/**
 * Date / site / checkpoint / verification filters for the supervisor's own scan
 * history (Supervisor Improvement Plan, Phase 5.1).
 *
 * The site and checkpoint options are only the ones the caller has actually
 * scanned, so no filter option can be a dead end.
 */
export default function ScanHistoryFilterBar({
  filters,
  sites,
  checkpoints,
  verificationOptions,
  onApply,
  onReset,
}: ScanHistoryFilterBarProps) {
  const [draft, setDraft] = useState<PatrolFilters>({ ...EMPTY_FILTERS, ...filters });

  // site and checkpoint are ids on the payload, so the string the select hands
  // back is coerced here rather than at every call site.
  const update = (key: keyof PatrolFilters, value: string) => {
    setDraft((current) => ({
      ...current,
      [key]: key === 'site' || key === 'checkpoint' ? (value === '' ? null : Number(value)) : value,
    }));
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <Label htmlFor="scan-filter-from">From</Label>
          <Input
            id="scan-filter-from"
            type="date"
            className="mt-1"
            value={draft.from ?? ''}
            onChange={(event) => update('from', event.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="scan-filter-to">To</Label>
          <Input
            id="scan-filter-to"
            type="date"
            className="mt-1"
            value={draft.to ?? ''}
            onChange={(event) => update('to', event.target.value)}
          />
        </div>

        <Select
          label="Site"
          name="site"
          value={draft.site ? String(draft.site) : ''}
          onChange={(event) => update('site', event.target.value)}
        >
          <option value="">All sites</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.label}
            </option>
          ))}
        </Select>

        <Select
          label="Checkpoint"
          name="checkpoint"
          value={draft.checkpoint ? String(draft.checkpoint) : ''}
          onChange={(event) => update('checkpoint', event.target.value)}
        >
          <option value="">All checkpoints</option>
          {checkpoints.map((checkpoint) => (
            <option key={checkpoint.id} value={checkpoint.id}>
              {checkpoint.label}
            </option>
          ))}
        </Select>

        <Select
          label="Location"
          name="location_verified"
          value={draft.location_verified ?? ''}
          onChange={(event) => update('location_verified', event.target.value)}
        >
          <option value="">Any location</option>
          {verificationOptions.map((option) => (
            <option key={option} value={option}>
              {verificationLabel(option)}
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
