import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import { ActionTile } from '@/Components/ui/ActionTile';
import { safeRoute } from '@/utils/route';
import type { AttendanceSummary } from '@/types/reports';

/**
 * The zone commander's quick-report row: this month's attendance figures, the
 * week's patrol scans, the open downs, and the bulk checkpoint QR download.
 *
 * The three counters are `StatCard`s in a `StatGrid`; the QR download is a
 * navigation shortcut, so it is an `ActionTile` and sits beside them rather
 * than pretending to be a fourth figure (design contract 2.2.4, 2.2.5).
 */
export default function ZoneQuickStats({
  attendanceSummary,
  patrolsThisWeek,
  downsOpen,
}: {
  attendanceSummary: AttendanceSummary;
  patrolsThisWeek: number;
  downsOpen: number;
}) {
  const monthAttendance = Object.values(attendanceSummary).reduce<number>(
    (total, count) => total + Number(count),
    0,
  );

  return (
    <>
      <StatGrid columns={3}>
        <StatCard
          icon={<IconMapper name="ClipboardList" size={20} />}
          title="Attendance (Month)"
          value={monthAttendance}
          subtitle="Records this month"
          color="blue"
        />
        <StatCard
          icon={<IconMapper name="ScanLine" size={20} />}
          title="Patrol Scans (Week)"
          value={patrolsThisWeek}
          subtitle="Checkpoints scanned"
          color="green"
        />
        <StatCard
          icon={<IconMapper name="AlertTriangle" size={20} />}
          title="Open Downs"
          value={downsOpen}
          subtitle="Awaiting resolution"
          color="amber"
        />
      </StatGrid>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <ActionTile
          icon={<IconMapper name="QrCode" size={22} />}
          title="Checkpoint QR Codes"
          description="Download every checkpoint code for your zone"
          href={safeRoute('zone.checkpoints.download-bulk')}
          color="bg-coin-600"
        />
      </div>
    </>
  );
}
