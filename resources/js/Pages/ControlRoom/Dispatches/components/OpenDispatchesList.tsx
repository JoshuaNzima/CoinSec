import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import OpenDispatchCard from './OpenDispatchCard';
import type { DispatchOpenRow } from '../dispatchTypes';

// ===================================================================
// Open dispatches board (master Wave 3.1, Control Room cluster)
// ===================================================================
// The grid of vehicles currently out, plus its empty state. The old body built
// the whole board inline - the `Card`, the heading, a `.map` over the rows and
// the empty branch all in the page - so the page read as a layout rather than a
// shell. One component per board now (design contract 3.3).
// ===================================================================

export interface OpenDispatchesListProps {
  rows: DispatchOpenRow[];
  onRecordReturn: (dispatchId: number) => void;
}

export default function OpenDispatchesList({ rows, onRecordReturn }: OpenDispatchesListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Truck" size={18} />
          Open Dispatches
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <EmptyState
            title="No open dispatches"
            description="When you dispatch a vehicle, it will appear here until it is returned."
            size="sm"
            contentClassName="py-6"
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((dispatch) => (
              <OpenDispatchCard key={dispatch.id} dispatch={dispatch} onRecordReturn={onRecordReturn} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
