import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge, type BadgeVariant } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import type { ZoneGuardRow } from '../types';

/** What a guard's row can be doing today. The badge and the button share it. */
type ZoneGuardState = 'not-checked-in' | 'absent' | 'on-duty' | 'present' | 'completed';

/**
 * Read a guard row's own state once.
 *
 * Deriving it twice - once for the chip and once for the action - is how the
 * two drift apart, so the badge and the button both read this.
 */
function guardState(guard: ZoneGuardRow): ZoneGuardState {
  const attendance = guard.attendance;
  if (attendance?.status === 'absent') return 'absent';
  if (!attendance?.check_in_time && attendance?.status !== 'present') return 'not-checked-in';
  if (attendance?.check_in_time && !attendance?.check_out_time) return 'on-duty';
  if (attendance?.status === 'present' && !attendance?.check_in_time) return 'present';
  return 'completed';
}

const STATE_BADGE: Record<ZoneGuardState, { label: string; variant: BadgeVariant }> = {
  'not-checked-in': { label: 'Not Checked In', variant: 'outline' },
  absent: { label: 'Absent', variant: 'destructive' },
  'on-duty': { label: 'On Duty', variant: 'success' },
  present: { label: 'Present · review needed', variant: 'success' },
  completed: { label: 'Completed', variant: 'default' },
};

/** One guard row: who they are, today's times, and the action they can take. */
function ZoneGuardRowItem({
  guard,
  onMarkPresent,
  onMarkAbsent,
  onCheckOut,
}: {
  guard: ZoneGuardRow;
  onMarkPresent: (guard: ZoneGuardRow) => void;
  onMarkAbsent: (guard: ZoneGuardRow) => void;
  onCheckOut: (guard: ZoneGuardRow) => void;
}) {
  const state = guardState(guard);
  const badge = STATE_BADGE[state];
  const attendance = guard.attendance;

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-coin-300 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-coin-700">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coin-700 font-bold text-white">
              {guard.name.charAt(0)}
            </span>
            <div className="min-w-0">
              <div className="truncate font-semibold text-gray-900 dark:text-gray-100">{guard.name}</div>
              <div className="truncate text-xs text-gray-600 dark:text-gray-300">
                {guard.employee_id} - {guard.phone}
              </div>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={badge.variant}>{badge.label}</Badge>
            {attendance?.check_in_time && (
              <span className="text-xs text-gray-600 dark:text-gray-300">
                In: <span className="font-medium">{attendance.check_in_time}</span>
              </span>
            )}
            {attendance?.check_out_time && (
              <span className="text-xs text-gray-600 dark:text-gray-300">
                Out: <span className="font-medium">{attendance.check_out_time}</span>
              </span>
            )}
          </div>

          {(attendance?.check_in_photo_url || attendance?.check_out_photo_url) && (
            <div className="mt-2 flex flex-wrap gap-3">
              {attendance?.check_in_photo_url && (
                <a
                  href={attendance.check_in_photo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                >
                  View check-in photo
                </a>
              )}
              {attendance?.check_out_photo_url && (
                <a
                  href={attendance.check_out_photo_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                >
                  View check-out photo
                </a>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
          {(state === 'not-checked-in' || state === 'absent') && (
            <Button onClick={() => onMarkPresent(guard)}>Mark Present</Button>
          )}
          {state === 'present' && (
            <Button variant="destructive" onClick={() => onMarkAbsent(guard)}>
              Mark Absent
            </Button>
          )}
          {state === 'on-duty' && (
            <Button variant="destructive" onClick={() => onCheckOut(guard)}>
              Check Out
            </Button>
          )}
          {state === 'completed' && (
            <Button disabled variant="outline">
              Completed
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The zone commander's guards for today, filtered by the search above them.
 *
 * A guard who is already in the list but matches no search term is not a
 * missing guard, so the empty state says the filters are the reason.
 */
export default function ZoneAttendanceList({
  guards,
  isFiltered,
  onMarkPresent,
  onMarkAbsent,
  onCheckOut,
}: {
  guards: ZoneGuardRow[];
  isFiltered: boolean;
  onMarkPresent: (guard: ZoneGuardRow) => void;
  onMarkAbsent: (guard: ZoneGuardRow) => void;
  onCheckOut: (guard: ZoneGuardRow) => void;
}) {
  return (
    <Card>
      <CardContent className="space-y-3">
        {guards.length === 0 ? (
          <EmptyState
            title={isFiltered ? 'No guards match this search' : 'No guards in your zone yet'}
            description={
              isFiltered
                ? 'Clear the search to see every guard assigned to your zone.'
                : 'Guards assigned to your zone appear here once a zone commander assigns them.'
            }
            icon={<IconMapper name="Users" size={28} />}
          />
        ) : (
          guards.map((guard) => (
            <ZoneGuardRowItem
              key={guard.id}
              guard={guard}
              onMarkPresent={onMarkPresent}
              onMarkAbsent={onMarkAbsent}
              onCheckOut={onCheckOut}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
