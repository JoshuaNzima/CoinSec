import React from 'react';
import { Card, CardContent } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import ClientRow from './ClientRow';
import type { ClientRow as ClientRowType } from '../clientTypes';

// ===================================================================
// Clients list (master Wave 3.1, Control Room cluster)
// ===================================================================
// The divided list of client rows, or the shared empty state when a filter
// matched nothing. The page used to inline both branches - a hand-rolled
// empty block and the row loop - directly in its body. Routing the empty case
// through `EmptyState` keeps it on the shared primitive (design contract 8.4).
// ===================================================================

export interface ClientListProps {
  clients: ClientRowType[];
}

export default function ClientList({ clients }: ClientListProps) {
  if (clients.length === 0) {
    return (
      <EmptyState
        variant="card"
        icon={<IconMapper name="Building" size={48} />}
        title="No clients found."
        description="Try adjusting your search or filters."
      />
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {clients.map((client) => (
            <ClientRow key={client.id} client={client} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
