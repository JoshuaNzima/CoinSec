import React from 'react';
import IconMapper from '@/Components/IconMapper';
import ScanQualityRollup from '@/Components/ControlRoom/ScanQualityRollup';
import type { ScanTagPeriod, ScanTagSummary } from '@/types/scanTags';

interface ScanTagsSummaryBarProps {
  summary: ScanTagSummary;
  period: ScanTagPeriod;
}

/** The preset written out, so the period tile says which window it counts. */
const PRESET_LABELS: Record<string, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  last_24_hours: 'Last 24h',
  last_7_days: 'Last 7 days',
  last_30_days: 'Last 30 days',
  this_month: 'This month',
  custom: 'Custom range',
  all: 'All time',
};

interface StatTileProps {
  label: string;
  value: number;
  icon: string;
  hint?: string;
}

/** One figure: a label, the number and the icon that identifies it. */
function StatTile({ label, value, icon, hint }: StatTileProps) {
  return (
    <div
      title={hint}
      className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none"
    >
      <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        <IconMapper name={icon} size={14} className="shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 text-xl font-bold text-gray-900 dark:text-gray-50">{value.toLocaleString()}</div>
    </div>
  );
}

/**
 * The page's headline figures. Every number comes from the same scoped query
 * as the list beneath it, so the bar can never disagree with the rows.
 */
export function ScanTagsSummaryBar({ summary, period }: ScanTagsSummaryBarProps) {
  const periodLabel = PRESET_LABELS[period.preset] ?? 'Selected period';

  return (
    <section aria-label="Scan summary" className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label={periodLabel}
          value={summary.period}
          icon="Calendar"
          hint="Scans in the active period, after every filter"
        />
        <StatTile label="Today" value={summary.today} icon="Sun" hint="Scans taken since midnight" />
        <StatTile
          label="Sites"
          value={summary.sites_with_scans}
          icon="Building2"
          hint="Sites with at least one scan in the period"
        />
        <StatTile
          label="Site scans"
          value={summary.by_origin?.site ?? 0}
          icon="QrCode"
          hint="Scans taken from a site QR code"
        />
        <StatTile
          label="Patrols"
          value={summary.by_origin?.checkpoint ?? 0}
          icon="MapPin"
          hint="Scans taken at a patrol checkpoint"
        />
        <StatTile label="All time" value={summary.total} icon="History" hint="Every scan matching the filters" />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Location quality
          </span>
          <ScanQualityRollup
            quality={{
              high: summary.by_quality?.high ?? 0,
              medium: summary.by_quality?.medium ?? 0,
              low: summary.by_quality?.low ?? 0,
            }}
          />
        </div>
        {period.from && period.to ? (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {period.from} to {period.to}
          </span>
        ) : null}
      </div>
    </section>
  );
}

export default ScanTagsSummaryBar;
