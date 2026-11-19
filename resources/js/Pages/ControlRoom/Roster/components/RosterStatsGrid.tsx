import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { RosterStats } from '../rosterTypes';

// ===================================================================
// Roster KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// What the roster is working with. The old page hand-rolled this row as a
// `grid-cols-2 lg:grid-cols-5` of five `StatCard`s - a private column count no
// other page shares, which is what `StatGrid` exists to remove (standard S2).
//
// It is four tiles rather than five because `StatGrid` offers 2, 3, 4 or 6
// columns and nothing in between: five tiles leave a hole in a six-column row
// and orphan a card in a four-column one. The two calendar counts were the
// obvious pair to merge - both are "what is drawn on the grid" - so they share
// one tile whose subtitle still reports each figure separately. No number the
// old row showed is missing; only the empty cell is.
// ===================================================================

/** What `StatGrid`'s widest tier can balance. */
const KPI_COLUMNS = 4;

export default function RosterStatsGrid({ stats }: { stats: RosterStats }) {
  const calendarEvents = stats.offDays + stats.holidays;

  return (
    <StatGrid columns={KPI_COLUMNS}>
      <StatCard
        icon={<IconMapper name="Users" size={24} />}
        title="Guards"
        value={stats.guards}
        subtitle="Active guards"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="MapPin" size={24} />}
        title="Sites"
        value={stats.sites}
        subtitle="Active sites"
        color="indigo"
      />
      <StatCard
        icon={<IconMapper name="Clock" size={24} />}
        title="Templates"
        value={stats.shifts}
        subtitle="Shift templates"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="CalendarDays" size={24} />}
        title="Calendar Events"
        value={calendarEvents}
        subtitle={`${stats.offDays} off day${stats.offDays === 1 ? '' : 's'}, ${stats.holidays} holiday${
          stats.holidays === 1 ? '' : 's'
        }`}
        color="rose"
      />
    </StatGrid>
  );
}
