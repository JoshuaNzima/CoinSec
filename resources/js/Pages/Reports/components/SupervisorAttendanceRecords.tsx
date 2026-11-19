import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import StatusBadge from './StatusBadge';
import type { Paginated, SupervisorAttendanceRecord } from '@/types/reports';

/**
 * The supervisor's paginated attendance records.
 *
 * The paginator props are read straight off the payload: Laravel serialises a
 * `LengthAwarePaginator` with `current_page` / `last_page` / `from` / `to` at
 * the top level, not under a `meta` key. Reading `attendanceRecords.meta` -
 * which is what this table did before - silently yielded `undefined` and no
 * page buttons ever rendered.
 */
export default function SupervisorAttendanceRecords({
  records,
  onPageChange,
}: {
  records: Paginated<SupervisorAttendanceRecord>;
  onPageChange: (page: number) => void;
}) {
  const rows = records.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="ClipboardList" size={20} className="text-coin-500" />
          Attendance Records
          {records.total > 0 && (
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
              ({records.from ?? 0}-{records.to ?? 0} of {records.total})
            </span>
          )}
        </CardTitle>
      </CardHeader>

      {rows.length === 0 ? (
        <CardContent>
          <EmptyState
            title="No attendance records in this range"
            description="Adjust the date range above, or check that your guards have attendance logged for these dates."
            icon={<IconMapper name="ClipboardX" size={28} />}
          />
        </CardContent>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Guard</TableHead>
                <TableHead>Site</TableHead>
                <TableHead>In</TableHead>
                <TableHead>Out</TableHead>
                <TableHead className="text-right">Hrs</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">{record.date}</TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{record.guard_name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{record.employee_id}</div>
                  </TableCell>
                  <TableCell className="text-gray-900 dark:text-gray-100">{record.site_name}</TableCell>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                    {record.check_in ?? '\u2014'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                    {record.check_out ?? '\u2014'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-gray-900 dark:text-gray-100">
                    {record.hours}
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
