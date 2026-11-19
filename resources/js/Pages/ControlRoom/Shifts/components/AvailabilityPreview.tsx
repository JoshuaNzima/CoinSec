import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { usePatternAvailability } from '../usePatternAvailability';
import {
  availabilityBadgeClass,
  availabilityCellLabel,
  availabilityReasonLabel,
  formatPatternDate,
} from '../patternDisplay';

interface AvailabilityPreviewProps {
  /** The guards to preview, in the order they should be listed. */
  guardIds: number[];
  /** Their names, keyed by id, for the row labels. */
  guardNames: Record<number, string>;
  /** The window to preview, `Y-m-d`. */
  start: string;
  end: string;
  onClose: () => void;
}

/**
 * Why each selected guard is working or off across a window.
 *
 * This is a read-only window onto `RotaResolver` - the same service the
 * scheduler reads - so an operator can see that a pattern produced no shift on
 * a Tuesday because the guard's rota template marks Tuesdays off, without
 * opening the rota planner and the guard record to find out. Nothing here is
 * editable: the days a guard works are the resolver's answer, not the pattern's.
 */
export default function AvailabilityPreview({
  guardIds,
  guardNames,
  start,
  end,
  onClose,
}: AvailabilityPreviewProps) {
  const { statuses, days, loading, error, reload } = usePatternAvailability(guardIds, start, end);

  return (
    <div className="rounded-xl border border-coin-200 bg-coin-50/40 p-4 dark:border-coin-900/40 dark:bg-coin-950/10">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <IconMapper name="CalendarSearch" size={18} className="text-coin-600 dark:text-coin-400" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Availability preview</h3>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {formatPatternDate(start)} to {formatPatternDate(end)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            <IconMapper name="RefreshCw" size={13} />
            Refresh
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <IconMapper name="X" size={13} />
            Close
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
          <IconMapper name="TriangleAlert" size={15} />
          {error}
        </div>
      )}

      {loading && days.length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">Loading availability...</p>
      ) : days.length === 0 ? (
        <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">
          No days in this window yet.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="hidden gap-2 text-[11px] text-gray-500 sm:grid sm:grid-cols-[160px_1fr] dark:text-gray-400">
            <span>Guard</span>
            <span>{days.length} day{days.length === 1 ? '' : 's'}</span>
          </div>

          {guardIds.map((guardId) => {
            const guardDays = statuses[String(guardId)] ?? [];
            return (
              <div
                key={guardId}
                className="grid grid-cols-1 gap-2 border-t border-gray-100 pt-3 first:border-t-0 first:pt-0 sm:grid-cols-[160px_1fr] dark:border-gray-800"
              >
                <div className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                  {guardNames[guardId] ?? `Guard #${guardId}`}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {guardDays.map((day) => (
                    <span
                      key={day.date}
                      title={availabilityReasonLabel(day.reason)}
                      className={`inline-flex flex-col items-center rounded-md px-2 py-1 text-[11px] leading-tight ${availabilityBadgeClass(
                        day.is_off,
                      )}`}
                    >
                      <span className="font-semibold">{availabilityCellLabel(day.date)}</span>
                      <span>{day.is_off ? 'Off' : 'Work'}</span>
                    </span>
                  ))}
                  {guardDays.length === 0 && (
                    <span className="text-xs text-gray-400 dark:text-gray-500">No data.</span>
                  )}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-400" />
              Working
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
              Off
            </span>
            <span>Hover a day to see why.</span>
          </div>
        </div>
      )}
    </div>
  );
}
