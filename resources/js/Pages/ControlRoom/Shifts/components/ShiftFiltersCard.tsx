import React from 'react';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import {
  SHIFT_GUARD_TYPES,
  type ShiftSiteOption,
  type ShiftSupervisorOption,
  type ShiftZoneOption,
} from '../../types';
import {
  SHIFT_FILTER_KEYS,
  hasActiveFilters,
  type ShiftFilterKey,
  type ShiftFilterState,
} from '../useShiftFilters';

/** The generic setter `useShiftFilters` exposes: the value is the key's own type. */
type SetFilter = <K extends ShiftFilterKey>(key: K, value: ShiftFilterState[K]) => void;

const FIELD_CLASS =
  'w-full border border-gray-200 dark:border-gray-700 rounded-md p-2 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100';
const LABEL_CLASS = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

/**
 * The shift filter bar and its active-filter chips.
 *
 * The bar was one form; the chips were seven near-identical 35-line blocks, one
 * per filter, each re-deriving the whole query string inline before navigating.
 * That is how one of them (the guard type) came to forget its own key. Both the
 * chips and the "how many are active" count are now driven by
 * `SHIFT_FILTER_KEYS`, so adding a filter is one entry in that array plus one
 * control below.
 */
export default function ShiftFiltersCard({
  state,
  zones,
  supervisors,
  sites,
  mobileOpen,
  onToggleMobile,
  onSet,
  onApply,
  onReset,
  onClear,
}: {
  state: ShiftFilterState;
  zones: ShiftZoneOption[];
  supervisors: ShiftSupervisorOption[];
  sites: ShiftSiteOption[];
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onSet: SetFilter;
  onApply: () => void;
  onReset: () => void;
  onClear: (key: ShiftFilterKey) => void;
}) {
  const activeCount = SHIFT_FILTER_KEYS.filter((key) => state[key] !== '').length;
  const anyActive = hasActiveFilters(state);

  const optionName = (list: { id: number; name: string }[], id: number | ''): string => {
    if (id === '') return '';
    return list.find((option) => option.id === id)?.name ?? String(id);
  };

  /** How one active filter reads on its chip. */
  const chipLabel = (key: ShiftFilterKey): string => {
    switch (key) {
      case 'search':
        return `Search: ${state.search}`;
      case 'guard_type':
        return `Type: ${SHIFT_GUARD_TYPES.find((type) => type.value === state.guard_type)?.label ?? state.guard_type}`;
      case 'zone_id':
        return `Zone: ${optionName(zones, state.zone_id)}`;
      case 'supervisor_id':
        return `Supervisor: ${optionName(supervisors, state.supervisor_id)}`;
      case 'site_id':
        return `Site: ${optionName(sites, state.site_id)}`;
      case 'date_from':
        return `From: ${state.date_from}`;
      case 'date_to':
        return `To: ${state.date_to}`;
      default:
        return '';
    }
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="sm:hidden flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <IconMapper name="Filter" size={16} />
            Filters
            {activeCount > 0 && (
              <span className="bg-coin-700 text-white text-xs px-1.5 py-0.5 rounded-full">{activeCount}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleMobile}
            className="text-sm text-coin-700 dark:text-coin-300 hover:underline"
          >
            {mobileOpen ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className={`${mobileOpen ? 'block' : 'hidden'} sm:block`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={LABEL_CLASS} htmlFor="shift-filter-search">
                Search
              </label>
              <div className="relative">
                <IconMapper name="Search" size={16} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  id="shift-filter-search"
                  className={`${FIELD_CLASS} pl-9`}
                  placeholder="Guard, site or shift name"
                  value={state.search}
                  onChange={(event) => onSet('search', event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') onApply();
                  }}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="shift-filter-zone">
                Zone
              </label>
              <select
                id="shift-filter-zone"
                className={FIELD_CLASS}
                value={state.zone_id}
                onChange={(event) => onSet('zone_id', event.target.value ? Number(event.target.value) : '')}
              >
                <option value="">All Zones</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="shift-filter-supervisor">
                Supervisor
              </label>
              <select
                id="shift-filter-supervisor"
                className={FIELD_CLASS}
                value={state.supervisor_id}
                onChange={(event) => onSet('supervisor_id', event.target.value ? Number(event.target.value) : '')}
              >
                <option value="">All Supervisors</option>
                {supervisors.map((supervisor) => (
                  <option key={supervisor.id} value={supervisor.id}>
                    {supervisor.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="shift-filter-site">
                Site
              </label>
              <select
                id="shift-filter-site"
                className={FIELD_CLASS}
                value={state.site_id}
                onChange={(event) => onSet('site_id', event.target.value ? Number(event.target.value) : '')}
              >
                <option value="">All Sites</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLASS} htmlFor="shift-filter-guard-type">
                Guard Type
              </label>
              <select
                id="shift-filter-guard-type"
                className={FIELD_CLASS}
                value={state.guard_type}
                onChange={(event) => onSet('guard_type', event.target.value)}
              >
                <option value="">All Types</option>
                {SHIFT_GUARD_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLASS} htmlFor="shift-filter-from">
                  Date From
                </label>
                <input
                  id="shift-filter-from"
                  type="date"
                  className={FIELD_CLASS}
                  value={state.date_from}
                  onChange={(event) => onSet('date_from', event.target.value)}
                />
              </div>
              <div>
                <label className={LABEL_CLASS} htmlFor="shift-filter-to">
                  Date To
                </label>
                <input
                  id="shift-filter-to"
                  type="date"
                  className={FIELD_CLASS}
                  value={state.date_to}
                  onChange={(event) => onSet('date_to', event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-4">
            <Button type="button" onClick={onApply}>
              <IconMapper name="Search" size={16} className="mr-2" />
              Apply Filters
            </Button>
            <Button type="button" variant="secondary" onClick={onReset}>
              Reset
            </Button>
          </div>
        </div>

        {anyActive && (
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">Active:</span>
            {SHIFT_FILTER_KEYS.map((key) =>
              state[key] === '' ? null : (
                <button
                  key={key}
                  type="button"
                  onClick={() => onClear(key)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 text-xs"
                  title={`Remove the ${key.replace(/_/g, ' ')} filter`}
                >
                  {chipLabel(key)}
                  <IconMapper name="X" size={12} />
                </button>
              ),
            )}
            <Button type="button" variant="secondary" size="sm" onClick={onReset}>
              Clear all
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
