import React from 'react';

// ===================================================================
// Single consolidated MiniStat — replaces all duplicate copies
// ===================================================================

export interface MiniStatProps {
  label: string;
  value: string | number;
  color?: string;
  /**
   * Optional leading glyph, rendered beside the label.
   *
   * Rule 3.3.4: an icon prop is always `ReactNode`, never a name string, so
   * the caller keeps control of `size` and `className`. Added so pages that
   * carried a local `MiniStat` fork with an icon can import this one instead
   * (design contract rule 3.3.1, banned pattern 8.4).
   */
  icon?: React.ReactNode;
}

export function MiniStat({ label, value, color = 'text-gray-900 dark:text-gray-100', icon }: MiniStatProps) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {icon ? <span className="shrink-0 text-coin-500">{icon}</span> : null}
        <span className="truncate">{label}</span>
      </div>
      <div className={`text-lg font-semibold ${color}`}>{value}</div>
    </div>
  );
}

export default MiniStat;
