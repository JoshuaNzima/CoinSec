import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import StatusBadge from './StatusBadge';
import type { OperationsAttendanceRecord, Paginated } from '@/types/reports';

/**
 * The operations day view's attendance table.
 *
 * It is its own component rather than a `OperationsLogTable` call because its
 * shape is genuinely different: two time columns, a numeric hours column and
 * a status column, where the logs are a title plus a description.
 */
export default function OperationsAttendanceTable({
  records,
  onPageChange,
}: {
  records: Paginated<OperationsAttendanceRecord>;
  onPageChange: (page: number) => void;
}) {
  const rows = records.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="ClipboardList" size={20} className="text-coin-500" />
          Attendance
          {records.total > 0 && (
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({records.total})</span>
          )}
        </CardTitle>
      </CardHeader>

      {rows.length === 0 ? (
        <CardContent>
          <EmptyState
            title="No attendance on this date"
            description="Pick another date above, or wait for the day's check-ins to come through."
            icon={<IconMapper name="ClipboardX" size={28} />}
          />
        </CardContent>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guard</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>In</TableHead>
                <TableHead>Out</TableHead>
                <TableHead className="text-right">Hrs</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((record) => (
                <TableRow key={record.id}>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{record.guard_name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{record.employee_id}</div>
                  </TableCell>
                  <TableCell className="text-gray-900 dark:text-gray-100">
                    {record.site_name ?? '\u2014'}
                  </TableCell>
                  <TableCell className="text-gray-900 dark:text-gray-100">
                    {record.client_name ?? '\u2014'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                    {record.check_in ?? '\u2014'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                    {record.check_out ?? '\u2014'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-gray-900 dark:text-gray-100">
                    {record.hours_worked}
                  </TableCell>
                  <TableCell>
                    <StatusBadge value={record.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination
            currentPage={records.current_page}
            lastPage={records.last_page}
            total={records.total}
            perPage={records.per_page}
            from={records.from ?? undefined}
            to={records.to ?? undefined}
            onPageChange={onPageChange}
          />
        </>
      )}
    </Card>
  );
}
