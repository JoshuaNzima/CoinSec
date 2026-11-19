import React from 'react';
import { Card } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import type { RosterShiftTemplate } from '../rosterTypes';

// ===================================================================
// Shift template panel (master Wave 3.1, Control Room cluster)
// ===================================================================
// Read-only: the roster page shows what templates exist and points at the shift
// screens to change them. Two defects in the old markup are fixed here.
//
//  1. It printed `{shift.required_guards ?? 0} guards required`, but
//     `RosterController::index` selected only `id, name, start_time, end_time,
//     status` - so `required_guards` was `undefined` on every row and the panel
//     read "0 guards required" under every template, whatever the template
//     actually asked for. The controller now selects the column.
//  2. The list was cut to six rows with no hint that it had been cut, so a site
//     with twelve templates looked like a site with six. The footer says how
//     many more there are.
// ===================================================================

/** How many templates the panel lists before the remainder is summarised. */
const TEMPLATE_PREVIEW_COUNT = 6;

export default function RosterShiftTemplatesCard({ shifts }: { shifts: RosterShiftTemplate[] }) {
  const visibleShifts = shifts.slice(0, TEMPLATE_PREVIEW_COUNT);
  const hiddenCount = shifts.length - visibleShifts.length;

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white">Shift templates</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Keep template shifts separate from daily roster edits.
          </p>
        </div>
        <Badge variant="secondary" className="shrink-0">
          {shifts.length}
        </Badge>
      </div>

      <div className="mt-4 space-y-2">
        {visibleShifts.map((shift) => (
          <div
            key={shift.id}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-700 dark:bg-gray-950/60"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-semibold text-gray-950 dark:text-white">{shift.name}</div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {shift.start_time} - {shift.end_time}
                </div>
              </div>
              <Badge variant={shift.status === 'active' ? 'default' : 'secondary'} className="shrink-0">
                {shift.status || 'active'}
              </Badge>
            </div>
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              {shift.required_guards ?? 0} guard{shift.required_guards === 1 ? '' : 's'} required
            </div>
          </div>
        ))}

        {hiddenCount > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            and {hiddenCount} more template{hiddenCount === 1 ? '' : 's'}
          </p>
        )}

        {shifts.length === 0 && (
          <EmptyState
            title="No templates yet"
            description="Create shift templates from the shift management screen."
            size="sm"
            contentClassName="py-6"
          />
        )}
      </div>
    </Card>
  );
}
