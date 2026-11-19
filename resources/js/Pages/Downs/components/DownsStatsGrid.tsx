import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard, type StatCardProps } from '@/Components/ui/StatCard';
import type { Down, DownStatus, DownsStats } from '../types';

/** The counter tiles a mode shows, in render order. */
interface DownStatDefinition {
  status: DownStatus;
  title: string;
  subtitle: string;
  icon: string;
  color: StatCardProps['color'];
  /** Whether the tile is drawn only when the mode manages that state. */
  requiresAbsconding?: boolean;
}

const STAT_DEFINITIONS: readonly DownStatDefinition[] = [
  {
    status: 'open',
    title: 'Open',
    subtitle: 'Awaiting action',
    icon: 'AlertCircle',
    color: 'blue',
  },
  {
    status: 'escalated',
    title: 'Escalated',
    subtitle: 'Needs attention',
    icon: 'TrendingUp',
    color: 'amber',
  },
  {
    status: 'resolved',
    title: 'Resolved',
    subtitle: 'Closed out',
    icon: 'CheckCircle',
    color: 'green',
  },
  {
    status: 'absconding',
    title: 'Absconding',
    subtitle: 'Unaccounted for',
    icon: 'ShieldAlert',
    color: 'purple',
    requiresAbsconding: true,
  },
];

/**
 * The page's KPI row.
 *
 * The controller's counters win when it sends them (Control Room counts every
 * down, not just the page it paginated); a mode whose controller sends none
 * falls back to counting the rows it did send, so the tiles always agree with
 * the list under them.
 */
export default function DownsStatsGrid({
  stats,
  downs,
  showAbsconding,
}: {
  stats?: DownsStats;
  downs: Down[];
  showAbsconding: boolean;
}) {
  const countByStatus = (status: DownStatus) => downs.filter((down) => down.status === status).length;

  const tiles = STAT_DEFINITIONS.filter((definition) => !definition.requiresAbsconding || showAbsconding).map(
    (definition): StatCardProps => {
      const serverValue = stats?.[definition.status];
      return {
        icon: <IconMapper name={definition.icon} size={20} />,
        title: definition.title,
        value: serverValue ?? countByStatus(definition.status),
        subtitle: definition.subtitle,
        color: definition.color,
      };
    },
  );

  return (
    <StatGrid columns={showAbsconding ? 4 : 3}>
      {tiles.map((tile) => (
        <StatCard key={tile.title} {...tile} />
      ))}
    </StatGrid>
  );
}
