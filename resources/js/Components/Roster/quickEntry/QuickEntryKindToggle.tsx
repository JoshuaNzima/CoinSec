import React from 'react';
import type { RosterQuickEntryKind } from '../quickEntryTypes';

// ===================================================================
// Quick entry - work/off switch (master Wave 3.1, Control Room cluster)
// ===================================================================
// Whether the entry books work or records an off day. In the old body this was
// four unlabelled radios - a pair rendered once inside the single tab and again
// inside the bulk one - wired to a separate `entryType` state that a `useEffect`
// then copied into the form, so the value the operator saw and the value that
// was posted could disagree for a render.
//
// There is one pair now, with a shared radio group name and a `<label>` each, and
// it writes `entry_type` straight into the form, so there is nothing to sync.
// ===================================================================

export interface QuickEntryKindToggleProps {
  kind: RosterQuickEntryKind;
  onChange: (kind: RosterQuickEntryKind) => void;
  /** Namespace for the radio group and its two control ids. */
  idPrefix: string;
}

const KINDS: ReadonlyArray<{ key: RosterQuickEntryKind; label: string; hint: string }> = [
  { key: 'work', label: 'Work', hint: 'Book a shift on a site' },
  { key: 'off', label: 'Off day', hint: 'Record the day as off' },
];

export default function QuickEntryKindToggle({ kind, onChange, idPrefix }: QuickEntryKindToggleProps) {
  return (
    <fieldset className="flex items-center gap-4">
      <legend className="sr-only">Entry type</legend>
      {KINDS.map((entry) => (
        <label key={entry.key} htmlFor={`${idPrefix}-kind-${entry.key}`} className="inline-flex items-center gap-2">
          <input
            id={`${idPrefix}-kind-${entry.key}`}
            type="radio"
            name={`${idPrefix}-kind`}
            value={entry.key}
            checked={kind === entry.key}
            onChange={() => onChange(entry.key)}
            className="text-coin-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300" title={entry.hint}>
            {entry.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
