import React from 'react';
import IconMapper from '@/Components/IconMapper';
import StatusBadge from '@/Components/Guards/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatTime } from './attendanceFormat';
import type { AttendancePaginator, AttendanceRecord } from '../types';

/** The hours cell, with the overtime the supervisor day records alongside it. */
function HoursCell({ record }: { record: AttendanceRecord }) {
  if (record.hours_worked == null) return <>-</>;
  const overtime = Number(record.overtime_hours ?? 0);

  return (
    <>
      {record.hours_worked}h
      {overtime > 0 && <span className="ml-1 text-xs text-orange-600 dark:text-orange-300">(+{overtime}h OT)</span>}
    </>
  );
}

/** One record as a card, for the phone layout. */
function AttendanceRecordCard({ record }: { record: AttendanceRecord }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="font-medium text-gray-900 dark:text-gray-100">{record.guard?.name || 'Unknown'}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{record.guard?.employee_id || ''}</div>
        </div>
        <StatusBadge status={record.status} type="attendance" />
      </div>

      {record.site && (
        <div className="mt-3 text-sm">
          <span className="text-gray-500 dark:text-gray-400">Site: </span>
          <span className="text-gray-900 dark:text-gray-100">
            {record.site.client_name} - {record.site.name}
          </span>
        </div>
      )}

      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-gray-500 dark:text-gray-400">In</dt>
          <dd className="text-gray-900 dark:text-gray-100">{formatTime(record.check_in_time)}</dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Out</dt>
          <dd className="text-gray-900 dark:text-gray-100">{formatTime(record.check_out_time)}</dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Hours</dt>
          <dd className="text-gray-900 dark:text-gray-100">
            <HoursCell record={record} />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-gray-500 dark:text-gray-400">By</dt>
          <dd className="truncate text-gray-900 dark:text-gray-100">{record.supervisor || '-'}</dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * The supervisor day's attendance records: a table on a wide screen, the same
 * records as cards on a phone, and the paginator for both.
 *
 * The two renderings are deliberate - seven columns of times do not read well
 * at 375 px even scrolling - so the table is hidden below `md` and the card
 * list is hidden from `md` up.
 */
export default function SupervisorAttendanceTable({
  records,
  onPageChange,
}: {
  records: AttendancePaginator;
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
            description="Pick another date, or check that your guards have attendance logged for the day you are looking at."
            icon={<IconMapper name="ClipboardX" size={28} />}
          />
        </CardContent>
      ) : (
        <>
          <CardContent className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guard</TableHead>
                  <TableHead>Site</TableHead>
                  <TableHead>Check In</TableHead>
                  <TableHead>Check Out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Supervisor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="font-medium text-gray-900 dark:text-gray-100">
                        {record.guard?.name || 'Unknown'}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{record.guard?.employee_id || ''}</div>
                    </TableCell>
                    <TableCell>
                      {record.site ? (
                        <>
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {record.site.client_name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{record.site.name}</div>
                        </>
                      ) : (
                        <span className="text-gray-400 dark:text-gray-500">N/A</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                      {formatTime(record.check_in_time)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                      {formatTime(record.check_out_time)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-gray-900 dark:text-gray-100">
                      <HoursCell record={record} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} type="attendance" />
                    </TableCell>
                    <TableCell className="text-gray-500 dark:text-gray-300">{record.supervisor || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>

          <CardContent className="space-y-3 md:hidden">
            {rows.map((record) => (
              <AttendanceRecordCard key={record.id} record={record} />
            ))}
          </CardContent>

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
