import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { guardTypeBadgeClass, guardTypeLabel } from '../shiftDisplay';
import { patternWindow } from '../patternDisplay';
import type { ShiftPatternRow } from '../patternTypes';

interface PatternCardProps {
  pattern: ShiftPatternRow;
  /** The guard's weekly off day, already turned into a name. */
  offDayLabel: string;
  onEdit: (pattern: ShiftPatternRow) => void;
  onDelete: (pattern: ShiftPatternRow) => void;
}

/**
 * One standing pattern.
 *
 * The card states the four things that decide what the scheduler will write: the
 * shift times (from the template), the site (pinned or the guard's assignment),
 * how the guard's days off are decided (their rota template and weekly off day),
 * and from when the pattern applies. An operator reading a row can therefore
 * tell why a guard is or is not on the roster without opening three other pages.
 */
export default function PatternCard({
  pattern,
  offDayLabel,
  onEdit,
  onDelete,
}: PatternCardProps) {
  const missingTemplate = pattern.schedule_shift_id === null;

  return (
    <div
      className="rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-coin-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-coin-700"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="truncate font-semibold text-gray-900 dark:text-gray-100">
              {pattern.guard_name ?? 'Unknown guard'}
            </span>
            {pattern.guard_type && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${guardTypeBadgeClass(pattern.guard_type)}`}
              >
                {guardTypeLabel(pattern.guard_type)}
              </span>
            )}
            {!pattern.is_active && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                Inactive
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <IconMapper name="Clock" size={14} />
              {patternWindow(pattern)}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <IconMapper name="CalendarX" size={13} />
              Weekly off: {offDayLabel}
            </span>
          </div>

          {missingTemplate && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              <IconMapper name="TriangleAlert" size={14} />
              No shift template - this pattern generates no shifts.
            </div>
          )}

          {pattern.notes && (
            <p className="mt-2 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">{pattern.notes}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:justify-end">
          <button
            type="button"
            onClick={() => onEdit(pattern)}
            className="rounded-md p-1.5 text-coin-600 transition-colors hover:bg-coin-50 hover:text-coin-700 dark:text-coin-400 dark:hover:bg-coin-950/30 dark:hover:text-coin-300"
            title="Edit pattern"
          >
            <IconMapper name="Pencil" size={16} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(pattern)}
            className="rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:text-red-300"
            title="Remove pattern"
          >
            <IconMapper name="Trash2" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
