import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import StatusBadge from '@/Components/Guards/StatusBadge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { safeRoute } from '@/utils/route';
import { formatTime } from './attendanceFormat';
import type { AttendancePaginator, AttendanceRecord } from '../types';

/** Why the edit control is inert, shown where the operator can read it. */
const EDIT_DISABLED_HINT =
  'Editing is only available on Tuesdays for Control Room operators. Please contact a Super Admin.';

/** The hours cell, with the overtime the record carries. */
function HoursCell({ record }: { record: AttendanceRecord }) {
  if (record.hours_worked == null) return <span className="text-gray-400 dark:text-gray-500">-</span>;
  const overtime = Number(record.overtime_hours ?? 0);

  return (
    <div>
      <span>{Number(record.hours_worked).toFixed(1)}h</span>
      {overtime > 0 && (
        <span className="ml-1 text-xs text-amber-600 dark:text-amber-400">+{overtime.toFixed(1)} OT</span>
      )}
    </div>
  );
}

/**
 * The control room's previous-week attendance history.
 *
 * The edit control is a link while the Tuesday window is open and a disabled
 * button outside it: a link that has to intercept its own click to explain
 * itself is worse than a control that is visibly unavailable.
 */
export default function ControlRoomAttendanceTable({
  records,
  canEdit,
  onPageChange,
}: {
  records: AttendancePaginator;
  canEdit: boolean;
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
            title="No attendance records found"
            description="Adjust the filters above, or check that the previous week has attendance logged for these guards."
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
                <TableHead>Check In</TableHead>
                <TableHead>Check Out</TableHead>
                <TableHead className="text-right">Hours</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">{record.date}</TableCell>
                  <TableCell>
                    <div className="font-medium text-gray-900 dark:text-gray-100">
                      {record.guard_relation?.name || 'Unknown'}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {record.guard_relation?.employee_id || ''}
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-700 dark:text-gray-300">
                    {record.client_site ? (
                      <>
                        <div className="font-medium">{record.client_site.name}</div>
                        {record.client_site.client && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {record.client_site.client.name}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500">-</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-300">
                    {formatTime(record.check_in_time)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-300">
                    {formatTime(record.check_out_time)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-gray-700 dark:text-gray-300">
                    <HoursCell record={record} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={record.status} type="attendance" />
                  </TableCell>
                  <TableCell>
                    {canEdit ? (
                      <Link href={safeRoute('control-room.attendance.edit', { attendance: record.id })}>
                        <Button size="sm" variant="outline">
                          <IconMapper name="Pencil" size={14} className="mr-1" />
                          Edit
                        </Button>
                      </Link>
                    ) : (
                      <Button size="sm" variant="outline" disabled title={EDIT_DISABLED_HINT}>
                        <IconMapper name="Pencil" size={14} className="mr-1" />
                        Edit
                      </Button>
                    )}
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
