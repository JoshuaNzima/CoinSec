import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';

/**
 * The four headline figures above the roster.
 *
 * Every value is derived from a list the page already holds - no figure here
 * issues a request of its own, so the row and the sections below it can never
 * disagree (standard S8).
 *
 * This replaced the page's gradient hero banner. A multi-stop gradient panel
 * carrying the page title is banned (design contract 2.3.2 and 8.5): it is the
 * header, it is unreadable in one of the two themes, and the title it wraps
 * belongs in `PageHeader`. The figures it held are the same four.
 */
export default function ShiftSummaryStats({
  templateCount,
  scheduledCount,
  selectedCount,
  supervisorCount,
}: {
  templateCount: number;
  scheduledCount: number;
  selectedCount: number;
  supervisorCount: number;
}) {
  return (
    <StatGrid columns={4}>
      <StatCard
        icon={<IconMapper name="ClipboardList" size={24} />}
        title="Shift Templates"
        value={templateCount}
        subtitle="Reusable shift patterns"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="CalendarClock" size={24} />}
        title="Scheduled Shifts"
        value={scheduledCount}
        subtitle="Generated from the roster"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="CheckSquare" size={24} />}
        title="Selected"
        value={selectedCount}
        subtitle="Ready for a bulk action"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="Users" size={24} />}
        title="Supervisors"
        value={supervisorCount}
        subtitle="Available to assign"
        color="purple"
      />
    </StatGrid>
  );
}
