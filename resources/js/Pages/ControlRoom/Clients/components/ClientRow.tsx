import React from 'react';
import { Link } from '@inertiajs/react';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { clientRoutes } from '../clientRoutes';
import { clientInitials, clientStatusBadgeClass, clientStatusLabel, siteCountLabel } from '../clientDisplay';
import type { ClientRow as ClientRowType } from '../clientTypes';

// ===================================================================
// One client row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The list's repeated tile, lifted out of the page body. The status badge and
// the "3 sites" line come from `clientDisplay` so the row and the stats grid
// cannot describe the same client differently.
// ===================================================================

export interface ClientRowProps {
  client: ClientRowType;
}

export default function ClientRow({ client }: ClientRowProps) {
  return (
    <div className="p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-coin-100 text-sm font-semibold text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
            {clientInitials(client.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate font-semibold text-gray-900 dark:text-gray-100">{client.name}</h3>
              <Badge className={clientStatusBadgeClass(client.status)}>{clientStatusLabel(client.status)}</Badge>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
              {client.email ? (
                <span className="flex min-w-0 items-center gap-1">
                  <IconMapper name="Mail" size={12} />
                  <span className="truncate">{client.email}</span>
                </span>
              ) : null}
              {client.phone ? (
                <span className="flex items-center gap-1">
                  <IconMapper name="Phone" size={12} />
                  {client.phone}
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <IconMapper name="MapPin" size={12} />
                {siteCountLabel(client.sites_count)}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={clientRoutes.show(client.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-coin-50 px-3 py-1.5 text-sm font-medium text-coin-700 transition-colors hover:bg-coin-100 dark:bg-coin-900/20 dark:text-coin-300 dark:hover:bg-coin-900/30"
          >
            <IconMapper name="Eye" size={14} />
            View
          </Link>
        </div>
      </div>
    </div>
  );
}
