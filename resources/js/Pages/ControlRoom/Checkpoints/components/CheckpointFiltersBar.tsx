import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import type {
  CheckpointGroupMode,
  CheckpointPrintLayout,
  CheckpointSiteOption,
} from '../checkpointTypes';

/** The one select style every control in this bar wears, dark twin included. */
const SELECT_CLASS =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/** One labelled control in the bar. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex-1">
      <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">{label}</label>
      {children}
    </div>
  );
}

export interface CheckpointFiltersBarProps {
  sites: CheckpointSiteOption[];
  siteId: string;
  status: string;
  groupBy: CheckpointGroupMode;
  printLayout: CheckpointPrintLayout;
  onSiteChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onGroupChange: (value: CheckpointGroupMode) => void;
  onPrintLayoutChange: (value: CheckpointPrintLayout) => void;
  /** Reload the list with the pending filter values. */
  onApply: () => void;
  /** Drop every filter and reload the unfiltered list. */
  onClear: () => void;
}

/**
 * The list's filter, grouping and print-layout controls.
 *
 * Four selects and two buttons that were inline markup in the page body; the
 * page now holds only the pending values and hands them here.
 */
export default function CheckpointFiltersBar({
  sites,
  siteId,
  status,
  groupBy,
  printLayout,
  onSiteChange,
  onStatusChange,
  onGroupChange,
  onPrintLayoutChange,
  onApply,
  onClear,
}: CheckpointFiltersBarProps) {
  return (
    <Card className="p-3 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Field label="Filter by Site">
          <select className={SELECT_CLASS} value={siteId} onChange={(event) => onSiteChange(event.target.value)}>
            <option value="">All Sites</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
                {site.client_name ? ` (${site.client_name})` : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status">
          <select className={SELECT_CLASS} value={status} onChange={(event) => onStatusChange(event.target.value)}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>

        <Field label="Group By">
          <select
            className={SELECT_CLASS}
            value={groupBy}
            onChange={(event) => onGroupChange(event.target.value as CheckpointGroupMode)}
          >
            <option value="site">Site</option>
            <option value="type">Type</option>
            <option value="none">None</option>
          </select>
        </Field>

        <Field label="Print Layout">
          <select
            className={SELECT_CLASS}
            value={printLayout}
            onChange={(event) => onPrintLayoutChange(event.target.value as CheckpointPrintLayout)}
          >
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </Field>

        <div className="flex items-end gap-2">
          <Button onClick={onApply} variant="outline" size="sm">
            Apply
          </Button>
          <Button onClick={onClear} variant="ghost" size="sm">
            Clear
          </Button>
        </div>
      </div>
    </Card>
  );
}
