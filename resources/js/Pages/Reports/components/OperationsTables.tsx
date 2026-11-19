import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { formatDateMW } from '@/Components/format';
import { safeRoute } from '@/utils/route';
import StatusBadge from './StatusBadge';
import OperationsAttendanceTable from './OperationsAttendanceTable';
import OperationsLogTable from './OperationsLogTable';
import type { OperationsLogColumn } from './OperationsLogTable';
import type {
  OperationsAttendanceRecord,
  OperationsAttendanceStats,
  OperationsDownRecord,
  OperationsIncidentRecord,
  Paginated,
} from '@/types/reports';

/** A date, a reporter and the client/site the record belongs to. Shared by both logs. */
function LoggedCell({ created_at, reporter_name, client_name, site_name }: {
  created_at: string | null;
  reporter_name: string | null;
  client_name: string | null;
  site_name: string | null;
}) {
  return (
    <>
      <div className="text-gray-900 dark:text-gray-100">{client_name ?? '\u2014'}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{site_name ?? '\u2014'}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">by {reporter_name ?? 'Unknown'}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{created_at ? formatDateMW('en-MW', created_at) : '\u2014'}</div>
    </>
  );
}

const INCIDENT_COLUMNS: OperationsLogColumn<OperationsIncidentRecord>[] = [
  {
    key: 'title',
    label: 'Incident',
    render: (row) => (
      <>
        <div className="font-medium text-gray-900 dark:text-gray-100">{row.title}</div>
        {row.description ? (
          <div className="max-w-md truncate text-xs text-gray-500 dark:text-gray-400">{row.description}</div>
        ) : null}
      </>
    ),
  },
  { key: 'severity', label: 'Severity', render: (row) => <StatusBadge value={row.severity} /> },
  { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
  {
    key: 'context',
    label: 'Logged',
    render: (row) => (
      <LoggedCell
        created_at={row.created_at}
        reporter_name={row.reporter_name}
        client_name={row.client_name}
        site_name={row.site_name}
      />
    ),
  },
];

const DOWN_COLUMNS: OperationsLogColumn<OperationsDownRecord>[] = [
  {
    key: 'title',
    label: 'Down',
    render: (row) => (
      <>
        <div className="font-medium text-gray-900 dark:text-gray-100">{row.title}</div>
        {row.description ? (
          <div className="max-w-md truncate text-xs text-gray-500 dark:text-gray-400">{row.description}</div>
        ) : null}
      </>
    ),
  },
  { key: 'type', label: 'Type', render: (row) => (row.type ? <StatusBadge value={row.type} /> : '\u2014') },
  { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
  {
    key: 'context',
    label: 'Logged',
    render: (row) => (
      <LoggedCell
        created_at={row.created_at}
        reporter_name={row.reporter_name}
        client_name={row.client_name}
        site_name={row.site_name}
      />
    ),
  },
];

/**
 * The operations day view: one date, the day's counters, and the three logs
 * behind them.
 *
 * The page carries three independent paginators, so each table moves through
 * its own query parameter (`attendance_page`, `incidents_page`, `downs_page`)
 * and changing the date resets all three by omitting them.
 */
export default function OperationsTables({
  date,
  stats,
  attendance,
  incidents,
  downs,
}: {
  date: string;
  stats: OperationsAttendanceStats;
  attendance: Paginated<OperationsAttendanceRecord>;
  incidents: Paginated<OperationsIncidentRecord>;
  downs: Paginated<OperationsDownRecord>;
}) {
  const [selectedDate, setSelectedDate] = useState(date);

  const navigate = (params: Record<string, string | number> = {}) => {
    router.get(
      safeRoute('operations.reports.index'),
      { date: selectedDate, ...params },
      { preserveState: true, preserveScroll: true },
    );
  };

  return (
    <>
      <Card>
        <CardContent>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="space-y-1.5 sm:w-64">
              <Label htmlFor="operations-report-date">Date</Label>
              <Input
                id="operations-report-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <Button onClick={() => navigate()}>Apply</Button>
          </div>
        </CardContent>
      </Card>

      <StatGrid>
        <StatCard
          icon={<IconMapper name="Users" size={20} />}
          title="Attendance Records"
          value={stats.total}
          subtitle="On this date"
          color="blue"
        />
        <StatCard
          icon={<IconMapper name="ClipboardCheck" size={20} />}
          title="Checked In"
          value={stats.checked_in}
          subtitle="Have a check-in time"
          color="green"
        />
        <StatCard
          icon={<IconMapper name="ClipboardList" size={20} />}
          title="Checked Out"
          value={stats.checked_out}
          subtitle="Completed their shift"
          color="cyan"
        />
        <StatCard
          icon={<IconMapper name="UserX" size={20} />}
          title="Absent"
          value={stats.absent}
          subtitle="Marked absent"
          color="red"
        />
      </StatGrid>

      <OperationsAttendanceTable
        records={attendance}
        onPageChange={(page) => navigate({ attendance_page: page })}
      />

      <OperationsLogTable<OperationsIncidentRecord>
        title="Incidents"
        icon="AlertTriangle"
        rows={incidents.data ?? []}
        paginator={incidents}
        onPageChange={(page) => navigate({ incidents_page: page })}
        columns={INCIDENT_COLUMNS}
        emptyTitle="No incidents logged"
        emptyDescription="Incidents raised in the field appear here as they are reported."
      />

      <OperationsLogTable<OperationsDownRecord>
        title="Downs"
        icon="Wrench"
        rows={downs.data ?? []}
        paginator={downs}
        onPageChange={(page) => navigate({ downs_page: page })}
        columns={DOWN_COLUMNS}
        emptyTitle="No downs logged"
        emptyDescription="A down is a guard who did not report for a shift."
      />
    </>
  );
}
