import React from 'react';
import type { RosterQuickEntryMode } from '../quickEntryTypes';

// ===================================================================
// Quick entry - mode tabs (master Wave 3.1, Control Room cluster)
// ===================================================================
// The single/bulk switch. In the old body the two tabs were two inline buttons
// that toggled a `mode` string and nothing else, while both tabs' bodies stayed
// mounted below - so the guard checklist and the single guard select were in the
// DOM at once, and both carried a "Select guard" option and a notes box with no
// way for a label or a screen reader to tell which tab it belonged to.
//
// Here the control declares itself a tablist with its two tabs selected by
// `aria-selected`, and the dialog mounts the body of the active tab only.
// ===================================================================

export interface QuickEntryModeTabsProps {
  mode: RosterQuickEntryMode;
  onChange: (mode: RosterQuickEntryMode) => void;
}

const TABS: ReadonlyArray<{ key: RosterQuickEntryMode; label: string }> = [
  { key: 'single', label: 'Single entry' },
  { key: 'bulk', label: 'Bulk entry' },
];

export default function QuickEntryModeTabs({ mode, onChange }: QuickEntryModeTabsProps) {
  return (
    <div role="tablist" aria-label="Entry mode" className="flex items-center gap-2 rounded-md bg-gray-100 p-1 dark:bg-gray-800">
      {TABS.map((tab) => {
        const isActive = tab.key === mode;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm transition ${
              isActive
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-100'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
