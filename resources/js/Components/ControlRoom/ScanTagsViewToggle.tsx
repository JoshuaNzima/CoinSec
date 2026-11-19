import React from 'react';
import IconMapper from '@/Components/IconMapper';
import type { ScanTagViewMode } from '@/types/scanTags';

interface ScanTagsViewToggleProps {
  value: ScanTagViewMode;
  onChange: (mode: ScanTagViewMode) => void;
  className?: string;
}

const MODES: { value: ScanTagViewMode; label: string; icon: string; hint: string }[] = [
  { value: 'grouped', label: 'Grouped', icon: 'LayoutGrid', hint: 'One collapsible card per site' },
  { value: 'flat', label: 'Flat', icon: 'List', hint: 'Every scan in one chronological table' },
  { value: 'map', label: 'Map', icon: 'Map', hint: 'The scans plotted on a map' },
];

/**
 * Grouped / Flat / Map. Grouped is the default because bucketing by site is
 * the point of the page; the other two are for operators who prefer them.
 */
export function ScanTagsViewToggle({ value, onChange, className = '' }: ScanTagsViewToggleProps) {
  return (
    <div
      className={`inline-flex rounded-lg border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-800/80 ${className}`}
      role="group"
      aria-label="Scan list layout"
    >
      {MODES.map((mode) => {
        const isActive = mode.value === value;

        return (
          <button
            key={mode.value}
            type="button"
            title={mode.hint}
            aria-pressed={isActive}
            onClick={() => onChange(mode.value)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 ${
              isActive
                ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-950 dark:text-gray-50'
                : 'text-gray-700 hover:bg-white/70 dark:text-gray-200 dark:hover:bg-gray-900/60'
            }`}
          >
            <IconMapper name={mode.icon} size={16} />
            <span>{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default ScanTagsViewToggle;
