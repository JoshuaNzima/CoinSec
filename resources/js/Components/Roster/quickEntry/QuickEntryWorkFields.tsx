import React from 'react';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import RosterFieldError from '../RosterFieldError';
import { ROSTER_FIELD_CLASS, toNumericField } from '../rosterFields';
import { QUICK_ENTRY_SHIFT_PRESETS, matchedQuickEntryPreset } from '../quickEntryForm';
import type { RosterQuickEntryFormBinding, RosterQuickEntrySite } from '../quickEntryTypes';

// ===================================================================
// Quick entry - work fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The site, the two times and the four shift presets. In the old body this was a
// `const workFields = (...)` JSX constant declared mid-component and rendered
// twice, once from each tab - so the same six controls existed once in the
// source and twice in the DOM whenever the mode switched.
//
// Two of its defects are fixed here:
//
//  1. The preset buttons lit from a test that compared the shift type alone for
//     'morning' and 'evening', so "Morning" lit up on any 06:00 start. All four
//     are decided by the preset table now, one rule for each.
//  2. The two time boxes wrote `start_time`/`end_time` and nothing else, so a
//     hand-typed 09:00-17:00 kept whatever shift type was last clicked and went
//     to the server labelled 'day'. Editing a time re-decides the type now, and
//     that is the one path - the fifth shift type, 'custom' - that the old form
//     could never send despite the controller accepting it.
// ===================================================================

export interface QuickEntryWorkFieldsProps {
  form: RosterQuickEntryFormBinding;
  sites: RosterQuickEntrySite[];
}

export default function QuickEntryWorkFields({ form, sites }: QuickEntryWorkFieldsProps) {
  const { data, setData, errors } = form;
  const activePreset = matchedQuickEntryPreset(data.shift_type, data.start_time, data.end_time);

  /**
   * Write one time and re-decide the shift type from the pair.
   *
   * A pair that matches the preset already selected keeps that preset; anything
   * else is a custom shift.
   */
  const setTime = (field: 'start_time' | 'end_time', value: string) => {
    const startTime = field === 'start_time' ? value : data.start_time;
    const endTime = field === 'end_time' ? value : data.end_time;

    setData('start_time', startTime);
    setData('end_time', endTime);
    setData('shift_type', matchedQuickEntryPreset(data.shift_type, startTime, endTime) ?? 'custom');
  };

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="quick-entry-site">Site</Label>
        <select
          id="quick-entry-site"
          className={ROSTER_FIELD_CLASS}
          value={data.client_site_id === '' ? '' : String(data.client_site_id)}
          onChange={(event) => setData('client_site_id', toNumericField(event.target.value))}
        >
          <option value="">Select site</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
        <RosterFieldError message={errors.client_site_id} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="quick-entry-start">Start time</Label>
          <Input
            id="quick-entry-start"
            type="time"
            value={data.start_time}
            onChange={(event) => setTime('start_time', event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="quick-entry-end">End time</Label>
          <Input
            id="quick-entry-end"
            type="time"
            value={data.end_time}
            onChange={(event) => setTime('end_time', event.target.value)}
          />
        </div>
      </div>

      <div>
        <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Shift type</span>
        <div className="flex flex-wrap gap-2">
          {QUICK_ENTRY_SHIFT_PRESETS.map((preset) => {
            const isActive = activePreset === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setData('shift_type', preset.key);
                  setData('start_time', preset.start_time);
                  setData('end_time', preset.end_time);
                }}
                className={`rounded-md px-3 py-1.5 text-sm transition ${
                  isActive
                    ? 'bg-coin-700 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <RosterFieldError message={errors.start_time ?? errors.end_time} />
        <RosterFieldError message={errors.shift_type} />
      </div>
    </div>
  );
}
