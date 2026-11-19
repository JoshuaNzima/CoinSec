import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import RecentDispatchRow from './RecentDispatchRow';
import type { DispatchRecentRow } from '../dispatchTypes';

// ===================================================================
// Recent dispatch activity (master Wave 3.1, Control Room cluster)
// ===================================================================
// The recent log plus its empty state, lifted out of the page body so the page
// composes boards rather than laying one out (design contract 3.3). The heading
// wears the shared `CardTitle`, where the old body hand-rolled an `h2` with its
// own font and colour pair.
// ===================================================================

export interface RecentDispatchesListProps {
  rows: DispatchRecentRow[];
}

export default function RecentDispatchesList({ rows }: RecentDispatchesListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="History" size={18} />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState
            title="No recent activity"
            description="Recent dispatch history will show here."
            size="sm"
            contentClassName="py-6"
          />
        ) : (
          <div>
            {rows.map((dispatch) => (
              <RecentDispatchRow key={dispatch.id} dispatch={dispatch} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
