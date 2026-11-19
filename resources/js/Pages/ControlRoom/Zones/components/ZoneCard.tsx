import React from 'react';
import { Link } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { zoneRoutes } from '../zoneRoutes';
import type { ZoneRow, ZoneStatus } from '../../types';

/** The coverage threshold above which a zone is "healthy". */
const COVERAGE_GOOD = 90;
/** The coverage threshold below which a zone is "critical". */
const COVERAGE_WARNING = 70;

/** The text colour for a coverage percentage. */
function coverageTextClass(coverage: number): string {
  if (coverage >= COVERAGE_GOOD) return 'text-green-600 dark:text-green-400';
  if (coverage >= COVERAGE_WARNING) return 'text-yellow-600 dark:text-yellow-400';
  return 'text-red-600 dark:text-red-400';
}

/** The bar colour for a coverage percentage. */
function coverageBarClass(coverage: number): string {
  if (coverage >= COVERAGE_GOOD) return 'bg-green-500';
  if (coverage >= COVERAGE_WARNING) return 'bg-yellow-500';
  return 'bg-red-500';
}

/** The badge classes for a zone status. */
function statusBadgeClass(status: ZoneStatus): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100';
    case 'understaffed':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100';
    case 'inactive':
      return 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-100';
  }
}

/** One zone row on the zones index: its figures, coverage and actions. */
export default function ZoneCard({
  zone,
  isRecalculating,
  onEdit,
  onDelete,
  onQuickAssign,
  onRecalculate,
}: {
  zone: ZoneRow;
  isRecalculating: boolean;
  onEdit: (zone: ZoneRow) => void;
  onDelete: (zone: ZoneRow) => void;
  onQuickAssign: (zone: ZoneRow) => void;
  onRecalculate: (zone: ZoneRow) => void;
}) {
  const coverage = zone.coverage_rate ?? 0;
  const coverageWidth = Math.min(coverage, 100);

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
      <div className="flex items-center justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <h4 className="font-medium text-gray-900 dark:text-gray-100">{zone.name}</h4>
            <Badge className={`text-xs ${statusBadgeClass(zone.status)}`}>{zone.status}</Badge>
            {zone.commander_name && (
              <span className="ml-2 text-xs px-2 py-0.5 rounded bg-coin-600/10 text-coin-800 dark:text-coin-200 dark:bg-coin-900/30">
                Cmdr: {zone.commander_name}
              </span>
            )}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">Code:</span> {zone.code} •
            <span className="font-medium">Guards:</span> {zone.active_guard_count ?? 0}/
            {zone.required_guard_count ?? 0} •<span className="font-medium">Sites:</span> {zone.sites_count ?? 0}
          </div>
        </div>
        <div className="text-right ml-4">
          <div className={`text-2xl font-bold ${coverageTextClass(coverage)}`}>{coverage.toFixed(1)}%</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Coverage</div>
        </div>
      </div>

      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mb-4">
        <div className={`h-2 rounded-full ${coverageBarClass(coverage)}`} style={{ width: `${coverageWidth}%` }} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
          asChild
        >
          <Link href={zoneRoutes.reports(zone.id)}>Zone Reports</Link>
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
          onClick={() => onEdit(zone)}
        >
          Edit
        </Button>
        <Button size="sm" variant="destructive" onClick={() => onDelete(zone)}>
          Delete
        </Button>
        <Button size="sm" variant="secondary" asChild>
          <Link href={zoneRoutes.assign(zone.id)}>Assign Guards</Link>
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onQuickAssign(zone)}>
          Quick Assign
        </Button>
        <Button size="sm" variant="secondary" asChild>
          <Link href={zoneRoutes.map(zone.id)}>Zone Map</Link>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-600"
          onClick={() => onRecalculate(zone)}
          disabled={isRecalculating}
        >
          <IconMapper name="RefreshCw" size={14} className={`mr-1 ${isRecalculating ? 'animate-spin' : ''}`} />
          {isRecalculating ? 'Recalculating...' : 'Recalculate'}
        </Button>
      </div>
    </div>
  );
}
