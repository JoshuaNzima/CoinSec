import React from 'react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { MONITORING_RANGES, MONITORING_REFRESH_OPTIONS } from '../monitoringRoutes';

/**
 * The board's controls: its time window, its polling interval, a manual
 * refresh and the connection banner.
 *
 * The window pills were inline markup in the page body whose selected style
 * was a five-line template literal; keeping them here means the "which window
 * is live" question has one answer, and the page only holds the current value.
 */
export default function MonitoringControls({
  range,
  onRangeChange,
  refreshMs,
  onRefreshMsChange,
  onRefresh,
  lastUpdated,
  error,
  showError,
  onRetry,
}: {
  range: string;
  onRangeChange: (range: string) => void;
  refreshMs: number;
  onRefreshMsChange: (ms: number) => void;
  onRefresh: () => void;
  lastUpdated: Date | null;
  error: string | null;
  /** True once the refresh has failed often enough to warrant the banner. */
  showError: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-medium text-gray-700 dark:text-gray-300">Time range:</span>
        {MONITORING_RANGES.map((option) => {
          const isActive = range === option.key;
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => onRangeChange(option.key)}
              aria-pressed={isActive}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-coin-600 bg-coin-600 text-white'
                  : 'border-gray-300 bg-white text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
        <label className="flex items-center gap-2">
          <span className="text-sm text-gray-600 dark:text-gray-400">Refresh:</span>
          <select
            value={String(refreshMs)}
            onChange={(event) => onRefreshMsChange(Number(event.target.value))}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
          >
            {MONITORING_REFRESH_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 px-3 dark:border-gray-600 dark:text-gray-200"
            onClick={onRefresh}
          >
            <IconMapper name="RefreshCw" size={14} className="mr-1.5" />
            Refresh now
          </Button>
          {lastUpdated && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>

      {showError && error && (
        <div className="w-full rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-900/20 md:order-last">
          <div className="flex items-center gap-3">
            <IconMapper name="AlertCircle" size={20} className="shrink-0 text-red-600 dark:text-red-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-800 dark:text-red-200">Connection issue</p>
              <p className="text-xs text-red-600 dark:text-red-300">{error}</p>
            </div>
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
