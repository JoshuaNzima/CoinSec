// ===================================================================
// Monitoring presentation helpers (master Wave 3.1)
// ===================================================================
// The coverage-status badge was written out three times - twice in the site
// row, once for the map legend - as the same `coverageStatus === 'full' ?
// 'bg-green-100 ...' : ...` chain, and the event severity map lived inline in
// the events list. Each is now one function, so the map legend and the site row
// cannot disagree about what "partial" is coloured, and `react-refresh` has a
// clean component boundary (this module exports functions, not components).
// ===================================================================

import type { BadgeVariant } from '@/Components/ui/badge';
import type { MonitoringCoverageStatus, MonitoringSeverity } from './monitoringTypes';

/** The dot colour the map legend and a site row share for each state. */
export const COVERAGE_LEGEND: ReadonlyArray<{ label: string; dotClassName: string }> = [
  { label: 'Full', dotClassName: 'bg-green-500' },
  { label: 'Partial', dotClassName: 'bg-amber-500' },
  { label: 'None', dotClassName: 'bg-red-500' },
  { label: 'Unknown', dotClassName: 'bg-gray-500' },
];

/** The badge variant a coverage state maps to. */
export function coverageVariant(status: MonitoringCoverageStatus | undefined): BadgeVariant {
  switch (status) {
    case 'full':
      return 'success';
    case 'partial':
      return 'warning';
    case 'none':
      return 'destructive';
    default:
      return 'secondary';
  }
}

/**
 * The full class string for a coverage badge.
 *
 * The shared `Badge` variants are close but not exact here: the coverage grid
 * wants a solid light/dark pill for each state rather than the translucent
 * panel the generic variants use, so the classes are spelled once, here.
 */
export function coverageBadgeClass(status: MonitoringCoverageStatus | undefined): string {
  switch (status) {
    case 'full':
      return 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100';
    case 'partial':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-800 dark:text-amber-100';
    case 'none':
      return 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-100';
  }
}

/** The badge variant a site's active/inactive status maps to. */
export function siteStatusBadgeClass(status: string): string {
  return status === 'active'
    ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
    : 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-100';
}

/** The badge variant an event severity maps to. */
export function severityVariant(severity: MonitoringSeverity): BadgeVariant {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'destructive';
    case 'medium':
      return 'warning';
    case 'low':
      return 'secondary';
    default:
      return 'default';
  }
}
