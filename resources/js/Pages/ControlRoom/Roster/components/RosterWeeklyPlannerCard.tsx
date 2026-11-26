import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';

// ===================================================================
// Weekly planner entry point (master Wave 3.1, Control Room cluster)
// ===================================================================
// A one-line card holding the page's only cross-page jump. It is its own file
// because the monthly page's right-hand column is a stack of three unrelated
// cards - the planner, the template list and the tools - and a column that
// renders three things at once is where a page body starts growing again.
// ===================================================================

export default function RosterWeeklyPlannerCard({ onOpenPlanner }: { onOpenPlanner: () => void }) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-950 dark:text-white">Advanced weekly planner</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Use for one-off changes. Standard shifts and weekly off-days are set in Shift Setup.
          </p>
        </div>
        <Button type="button" onClick={onOpenPlanner} className="shrink-0 gap-1">
          <IconMapper name="CalendarDays" size={16} />
          Open planner
        </Button>
      </div>
    </Card>
  );
}
