import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import type { GuardShiftRow } from '../../types';
import {
  formatShiftClock,
  formatShiftDate,
  guardShiftGuard,
  guardShiftGuardType,
  guardShiftSite,
  guardShiftStatusClass,
  guardShiftStatusLabel,
  guardTypeBadgeClass,
  guardTypeLabel,
} from '../shiftDisplay';

/**
 * One rostered guard shift.
 *
 * The row is a controlled component: selecting it, and opening one of its three
 * dialogs, are the page's decisions - the row only reports which shift the
 * action was for, which is what keeps the three "which shift is open" states in
 * one place instead of three.
 */
export default function GuardShiftListItem({
  shift,
  isSelected,
  isLoading,
  onToggleSelect,
  onView,
  onEdit,
  onCancel,
}: {
  shift: GuardShiftRow;
  isSelected: boolean;
  isLoading: boolean;
  onToggleSelect: (shiftId: number) => void;
  onView: (shiftId: number) => void;
  onEdit: (shift: GuardShiftRow) => void;
  onCancel: (shift: GuardShiftRow) => void;
}) {
  const guard = guardShiftGuard(shift);
  const site = guardShiftSite(shift);
  const guardType = guardShiftGuardType(shift);

  return (
    <div
      className={`group relative rounded-xl border transition-all duration-200 ${
        isSelected
          ? 'border-coin-500 bg-coin-50 dark:bg-coin-950/20'
          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-coin-300 dark:hover:border-coin-700'
      }`}
    >
      <div className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <input
              type="checkbox"
              className="mt-1 rounded border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-coin-600 focus:ring-coin-500"
              checked={isSelected}
              onChange={() => onToggleSelect(shift.id)}
              aria-label={`Select the shift for ${guard.name}`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">{guard.name}</span>
                <span className="text-gray-400" aria-hidden="true">
                  /
                </span>
                <span className="text-gray-600 dark:text-gray-400 truncate">{site.name}</span>
                {guardType && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${guardTypeBadgeClass(guardType)}`}>
                    {guardTypeLabel(guardType)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1.5">
                  <IconMapper name="Calendar" size={14} />
                  {formatShiftDate(shift.date)}
                </span>
                <span className="flex items-center gap-1.5">
                  <IconMapper name="Clock" size={14} />
                  {formatShiftClock(shift.start_time)} - {formatShiftClock(shift.end_time)}
                </span>
                {shift.shift_type && (
                  <span className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700">{shift.shift_type}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${guardShiftStatusClass(shift.status)}`}>
              {guardShiftStatusLabel(shift.status)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onView(shift.id)}
                className="p-1.5 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-700 transition-colors"
                disabled={isLoading}
                title="View"
              >
                <IconMapper name="Eye" size={16} />
              </button>
              <button
                type="button"
                onClick={() => onEdit(shift)}
                className="p-1.5 rounded-md text-coin-600 hover:text-coin-700 hover:bg-coin-50 dark:text-coin-400 dark:hover:text-coin-300 dark:hover:bg-coin-950/30 transition-colors"
                title="Reassign"
              >
                <IconMapper name="Pencil" size={16} />
              </button>
              <button
                type="button"
                onClick={() => onCancel(shift)}
                className="p-1.5 rounded-md text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-950/30 transition-colors"
                title="Cancel"
              >
                <IconMapper name="X" size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
      {shift.reason_for_cancellation && (
        <div className="px-4 pb-3">
          <Badge variant="destructive">Cancelled: {shift.reason_for_cancellation}</Badge>
        </div>
      )}
    </div>
  );
}
