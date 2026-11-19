import React from 'react';
import { Badge } from '@/Components/ui/badge';
import {
  dispatchStatusClasses,
  dispatchStatusLabel,
  driverName,
  formatDispatchDateTime,
  vehicleTag,
} from '../dispatchDisplay';
import type { DispatchRecentRow } from '../dispatchTypes';

// ===================================================================
// One recent dispatch (master Wave 3.1, Control Room cluster)
// ===================================================================
// The recent log's row. It stacks on phones rather than sitting in a fixed
// two-column flex, which is what the old inline row did - and at 375 px that ran
// the out/in timestamps off the card edge (design contract 2.5, standard S10).
// ===================================================================

export interface RecentDispatchRowProps {
  dispatch: DispatchRecentRow;
}

export default function RecentDispatchRow({ dispatch }: RecentDispatchRowProps) {
  return (
    <div className="flex flex-col gap-2 border-b border-gray-100 py-3 last:border-b-0 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
          {vehicleTag(dispatch.vehicle)}
        </div>
        <div className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">
          Driver: {driverName(dispatch.driver)}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
        <span>Out: {formatDispatchDateTime(dispatch.dispatched_at)}</span>
        <span>In: {formatDispatchDateTime(dispatch.returned_at)}</span>
        <Badge className={dispatchStatusClasses(dispatch.status)}>{dispatchStatusLabel(dispatch.status)}</Badge>
      </div>
    </div>
  );
}
