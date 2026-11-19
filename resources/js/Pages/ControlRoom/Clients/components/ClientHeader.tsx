import React from 'react';
import IconMapper from '@/Components/IconMapper';

// ===================================================================
// Clients list header (master Wave 3.1, Control Room cluster)
// ===================================================================
// The title block the list page opens with. The old header carried an
// "Add Client" button pointing at `control-room.clients.show` with
// `{ client: 'create' }` - a route that binds a client, so it 404d - because
// this module's routes are commented "view-only, assignments" and client
// creation lives in the Admin module. The button is gone; the page now offers
// only what its routes back.
// ===================================================================

export interface ClientHeaderProps {
  /** How many clients the current filter matched, for the subtitle. */
  total: number;
}

export default function ClientHeader({ total }: ClientHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">Clients</h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Client accounts, their sites and their guard assignments.
        </p>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
        <IconMapper name="Building" size={16} className="text-coin-600 dark:text-coin-400" />
        <span>
          {total} {total === 1 ? 'client' : 'clients'}
        </span>
      </div>
    </div>
  );
}
