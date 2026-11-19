import React from 'react';
import { Button } from '@/Components/ui/button';
import RosterFieldError from '../RosterFieldError';
import { toggledInList } from '../quickEntryForm';
import type { RosterQuickEntryFormBinding, RosterQuickEntryGuard } from '../quickEntryTypes';

// ===================================================================
// Quick entry - bulk guard checklist (master Wave 3.1, Control Room cluster)
// ===================================================================
// Which guards the bulk entry writes for. In the old body this was a grid of
// checkboxes over a local `selectedGuardIds` state, with a hand-written toggle
// and two text buttons ("Select All" / "Clear") styled inline.
//
// It reads and writes the form's own `guard_ids` now, which is the key the bulk
// endpoint validates, so the selection needs no translation on submit - and the
// toggle is the shared `toggledInList` rather than a fifth copy of it.
// ===================================================================

export interface QuickEntryGuardPickerProps {
  form: RosterQuickEntryFormBinding;
  guards: RosterQuickEntryGuard[];
  /** Namespace for the checklist's control ids. */
  idPrefix: string;
}

export default function QuickEntryGuardPicker({ form, guards, idPrefix }: QuickEntryGuardPickerProps) {
  const { data, setData, errors } = form;
  const selected = data.guard_ids;
  const allSelected = guards.length > 0 && selected.length === guards.length;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Guards ({selected.length} selected)
        </span>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setData('guard_ids', guards.map((guard) => guard.id))}
          >
            {allSelected ? 'All selected' : 'Select all'}
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setData('guard_ids', [])}>
            Clear
          </Button>
        </div>
      </div>

      <div className="max-h-32 overflow-auto rounded-md border border-gray-300 p-2 dark:border-gray-700">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {guards.map((guard) => (
            <label
              key={guard.id}
              htmlFor={`${idPrefix}-guard-${guard.id}`}
              className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300"
            >
              <input
                id={`${idPrefix}-guard-${guard.id}`}
                type="checkbox"
                checked={selected.includes(guard.id)}
                onChange={() => setData('guard_ids', toggledInList(selected, guard.id))}
                className="rounded border-gray-300 dark:border-gray-600"
              />
              <span className="truncate">{guard.name}</span>
            </label>
          ))}
        </div>
      </div>
      <RosterFieldError message={errors.guard_ids} />
    </div>
  );
}
