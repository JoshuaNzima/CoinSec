import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { humaniseWorkflowValue, shiftStatusVariant, shortTime } from '@/lib/statusBadges';
import type { ShiftRow } from '@/types/supervisor';

interface ShiftCardProps {
  shift: ShiftRow;
  /** Display label for the shift type, from config/shifts.php. */
  typeLabel: (shiftType: string) => string;
  onEdit: (shift: ShiftRow) => void;
  onStart: (shift: ShiftRow) => void;
  onEnd: (shift: ShiftRow) => void;
  onCancel: (shift: ShiftRow) => void;
  onDelete: (shift: ShiftRow) => void;
  busy?: boolean;
}

/**
 * One scheduled shift with its lifecycle actions (Supervisor Improvement Plan,
 * Phase 5.1).
 *
 * The controller decides what is possible (`can_start`, `can_end`,
 * `can_cancel`, `can_edit`), so this card never re-derives a rule the server
 * already owns - a button only appears when the action would be accepted.
 */
export default function ShiftCard({
  shift,
  typeLabel,
  onEdit,
  onStart,
  onEnd,
  onCancel,
  onDelete,
  busy = false,
}: ShiftCardProps) {
  const statusText = shift.status_badge?.text ?? humaniseWorkflowValue(shift.status);

  return (
    <li className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-gray-900 dark:text-gray-100">{shift.guard?.name ?? 'Guard removed'}</span>
            {shift.guard?.employee_id ? (
              <span className="font-mono text-xs text-gray-500 dark:text-gray-400">{shift.guard.employee_id}</span>
            ) : null}
            <Badge variant={shiftStatusVariant(shift.status)}>{statusText}</Badge>
            <Badge variant="outline">{typeLabel(shift.shift_type)}</Badge>
            {shift.is_overtime ? (
              <Badge variant="warning">
                Overtime{shift.overtime_hours !== null ? ` ${shift.overtime_hours}h` : ''}
              </Badge>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <IconMapper name="Calendar" size={14} />
              {shift.date ?? '-'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconMapper name="Clock" size={14} />
              {shortTime(shift.start_time)} - {shortTime(shift.end_time)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <IconMapper name="MapPin" size={14} />
              {shift.site?.name ?? 'No site'}
            </span>
            {shift.actual_start_time ? (
              <span className="inline-flex items-center gap-1.5 text-xs">
                <IconMapper name="Play" size={13} />
                Started {shortTime(shift.actual_start_time)}
                {shift.actual_end_time ? ` - ended ${shortTime(shift.actual_end_time)}` : ''}
              </span>
            ) : null}
          </div>

          {shift.instructions ? (
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium text-gray-700 dark:text-gray-300">Instructions:</span> {shift.instructions}
            </p>
          ) : null}

          {shift.notes ? (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium text-gray-700 dark:text-gray-300">Notes:</span> {shift.notes}
            </p>
          ) : null}

          {shift.reason_for_cancellation ? (
            <p className="mt-1 text-sm text-red-700 dark:text-red-300">
              <span className="font-medium">Cancelled:</span> {shift.reason_for_cancellation}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2 lg:justify-end">
          {shift.can_start ? (
            <Button size="sm" disabled={busy} onClick={() => onStart(shift)}>
              <IconMapper name="Play" size={14} className="mr-1.5" />
              Start
            </Button>
          ) : null}

          {shift.can_end ? (
            <Button size="sm" disabled={busy} onClick={() => onEnd(shift)}>
              <IconMapper name="Square" size={14} className="mr-1.5" />
              End
            </Button>
          ) : null}

          {shift.can_edit ? (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onEdit(shift)}>
              <IconMapper name="Pencil" size={14} className="mr-1.5" />
              Edit
            </Button>
          ) : null}

          {shift.can_cancel ? (
            <Button size="sm" variant="outline" disabled={busy} onClick={() => onCancel(shift)}>
              <IconMapper name="XCircle" size={14} className="mr-1.5" />
              Cancel
            </Button>
          ) : null}

          {shift.status === 'scheduled' ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => onDelete(shift)}
              className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <IconMapper name="Trash2" size={14} className="mr-1.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  );
}
