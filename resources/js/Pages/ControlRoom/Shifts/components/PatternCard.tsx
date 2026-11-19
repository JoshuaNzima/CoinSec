import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { guardTypeBadgeClass, guardTypeLabel } from '../shiftDisplay';
import {
  patternEffectiveLabel,
  patternShiftTypeClass,
  patternShiftTypeLabel,
  patternSiteLabel,
  patternWindow,
} from '../patternDisplay';
import type { ShiftPatternRow } from '../patternTypes';

interface PatternCardProps {
  pattern: ShiftPatternRow;
  /** The guard's rota template name, or a fallback when they have none. */
  rotaLabel: string;
  /** The guard's weekly off day, already turned into a name. */
  offDayLabel: string;
  /** True while this row's availability is being previewed. */
  isPreviewing: boolean;
  onPreview: (pattern: ShiftPatternRow) => void;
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
  rotaLabel,
  offDayLabel,
  isPreviewing,
  onPreview,
  onEdit,
  onDelete,
}: PatternCardProps) {
  const missingTemplate = pattern.schedule_shift_id === null;

  return (
    <div
      className={`rounded-xl border bg-white p-4 transition-all duration-200 dark:bg-gray-800 ${
        isPreviewing
          ? 'border-coin-500 dark:border-coin-500'
          : 'border-gray-200 hover:border-coin-300 dark:border-gray-700 dark:hover:border-coin-700'
      }`}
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
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${patternShiftTypeClass(pattern.shift_type)}`}
            >
              {patternShiftTypeLabel(pattern.shift_type)}
            </span>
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
            <span className="flex items-center gap-1.5">
              <IconMapper name="MapPin" size={14} />
              {patternSiteLabel(pattern)}
            </span>
            <span className="flex items-center gap-1.5">
              <IconMapper name="CalendarDays" size={14} />
              {patternEffectiveLabel(pattern)}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <IconMapper name="CalendarOff" size={13} />
              Days off: {rotaLabel}
            </span>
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
            onClick={() => onPreview(pattern)}
            className={`rounded-md p-1.5 transition-colors ${
              isPreviewing
                ? 'bg-coin-100 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200'
            }`}
            title="Preview availability"
          >
            <IconMapper name="CalendarSearch" size={16} />
          </button>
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
