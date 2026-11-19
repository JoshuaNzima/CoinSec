import React, { useEffect, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import IconMapper from '@/Components/IconMapper';
import ScanTagFilterSelect, { type ScanTagFilterSelectOption } from '@/Components/ControlRoom/ScanTagFilterSelect';
import ScanTagCustomRange from '@/Components/ControlRoom/ScanTagCustomRange';
import { scanTagExportUrl, scanTagQueryString } from '@/utils/scanTagQuery';
import type { ScanTagFilterOptions, ScanTagFilters, ScanTagFilterOverrides } from '@/types/scanTags';

interface ScanTagsFilterPanelProps {
  options: ScanTagFilterOptions;
  filters: ScanTagFilters;
  onChange: (overrides: ScanTagFilterOverrides) => void;
  onReset: () => void;
}

/** Every preset the server resolves, in the order an operator scans them. */
export const PRESET_OPTIONS: ScanTagFilterSelectOption[] = [
  { value: 'last_24_hours', label: 'Last 24 hours' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 days' },
  { value: 'last_30_days', label: 'Last 30 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

export const ORIGIN_OPTIONS: ScanTagFilterSelectOption[] = [
  { value: 'site', label: 'Site scans' },
  { value: 'checkpoint', label: 'Checkpoint patrols' },
];

export const QUALITY_OPTIONS: ScanTagFilterSelectOption[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

/** An id/label list from the server becomes a value/label list for a select. */
function toSelectOptions(list: { id: number; label: string }[]): ScanTagFilterSelectOption[] {
  return list.map((entry) => ({ value: String(entry.id), label: entry.label }));
}

/**
 * Every filter is server-side and lives in the URL, so the options come from
 * dedicated lists rather than from whatever happens to be on the current page.
 */
export function ScanTagsFilterPanel({ options, filters, onChange, onReset }: ScanTagsFilterPanelProps) {
  const [search, setSearch] = useState(filters.q ?? '');

  useEffect(() => {
    setSearch(filters.q ?? '');
  }, [filters.q]);

  const isCustom = filters.preset === 'custom';

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    onChange({ q: search.trim() });
  };

  return (
    <section
      aria-label="Scan filters"
      className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm shadow-black/5 sm:p-4 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ScanTagFilterSelect
          label="Site"
          value={String(filters.site ?? '')}
          placeholder="All sites"
          options={toSelectOptions(options.sites)}
          onChange={(value) => onChange({ site: value })}
        />
        <ScanTagFilterSelect
          label="Client"
          value={String(filters.client ?? '')}
          placeholder="All clients"
          options={toSelectOptions(options.clients)}
          onChange={(value) => onChange({ client: value })}
        />
        <ScanTagFilterSelect
          label="Zone"
          value={String(filters.zone ?? '')}
          placeholder="All zones"
          options={toSelectOptions(options.zones)}
          onChange={(value) => onChange({ zone: value })}
        />
        <ScanTagFilterSelect
          label="Scanner"
          value={String(filters.supervisor ?? '')}
          placeholder="All scanners"
          options={toSelectOptions(options.supervisors)}
          onChange={(value) => onChange({ supervisor: value })}
        />

        <ScanTagFilterSelect
          label="Origin"
          value={filters.origin ?? ''}
          placeholder="All origins"
          options={ORIGIN_OPTIONS}
          onChange={(value) => onChange({ origin: value })}
        />
        <ScanTagFilterSelect
          label="Quality"
          value={filters.quality ?? ''}
          placeholder="All qualities"
          options={QUALITY_OPTIONS}
          onChange={(value) => onChange({ quality: value })}
        />
        <ScanTagFilterSelect
          label="Period"
          value={filters.preset ?? 'all'}
          placeholder="All time"
          options={PRESET_OPTIONS}
          onChange={(value) => onChange({ preset: value })}
        />
        {isCustom ? (
          <ScanTagCustomRange
            from={filters.from}
            to={filters.to}
            onChange={(range) => onChange({ preset: 'custom', from: range.from, to: range.to })}
          />
        ) : (
          <div className="flex items-end">
            <form onSubmit={submitSearch} className="flex w-full items-end gap-2">
              <div className="min-w-0 flex-1">
                <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  Search
                </span>
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Checkpoint, site or scanner"
                  aria-label="Search scans"
                />
              </div>
              <Button type="submit" variant="secondary" title="Search">
                <IconMapper name="Search" size={16} />
              </Button>
            </form>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-2">
          {isCustom ? (
            <form onSubmit={submitSearch} className="flex items-center gap-2">
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Checkpoint, site or scanner"
                aria-label="Search scans"
                className="w-56"
              />
              <Button type="submit" variant="secondary" title="Search">
                <IconMapper name="Search" size={16} />
              </Button>
            </form>
          ) : null}
          <Button type="button" variant="ghost" onClick={onReset} title="Clear every filter">
            <IconMapper name="RotateCcw" size={16} className="mr-1.5" />
            Reset
          </Button>
        </div>

        <a
          href={`${scanTagExportUrl()}${scanTagQueryString(filters, { q: search.trim() })}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-coin-200 px-3 py-2 text-sm font-medium text-coin-800 transition hover:bg-coin-50 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-900"
          title="Download the filtered scans as CSV"
        >
          <IconMapper name="Download" size={16} />
          Export CSV
        </a>
      </div>
    </section>
  );
}

export default ScanTagsFilterPanel;
