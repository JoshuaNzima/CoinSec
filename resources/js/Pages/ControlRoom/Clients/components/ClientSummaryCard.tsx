import React from 'react';
import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { clientRoutes } from '../clientRoutes';
import { clientInitials, clientStatusBadgeClass, clientStatusLabel } from '../clientDisplay';
import type { ClientDetail } from '../clientTypes';

// ===================================================================
// Client summary (master Wave 3.1, Control Room cluster)
// ===================================================================
// The detail page's opening card: who the client is, and the way back to the
// list. Lifted out of the show page's body so the page reads as a list of
// sections.
// ===================================================================

export interface ClientSummaryCardProps {
  client: ClientDetail;
}

/** One labelled fact, or nothing when the client has not recorded it. */
function Fact({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="font-medium text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  );
}

export default function ClientSummaryCard({ client }: ClientSummaryCardProps) {
  const siteCount = client.sites?.length ?? 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-coin-100 text-sm font-semibold text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
              {clientInitials(client.name)}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">
                {client.name}
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <Badge className={clientStatusBadgeClass(client.status)}>{clientStatusLabel(client.status)}</Badge>
              </div>
            </div>
          </div>
          <Link
            href={clientRoutes.index()}
            className="inline-flex items-center gap-1 self-start rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 sm:self-auto"
          >
            <IconMapper name="ArrowLeft" size={14} />
            Back to Clients
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Fact label="Contact" value={client.contact_person} />
          <Fact label="Phone" value={client.phone} />
          <Fact label="Email" value={client.email} />
          <Fact label="Address" value={client.address} />
          <Fact
            label="Supervisor"
            value={client.supervisor?.name ?? (client.supervisor_id ? 'Assigned' : 'Not assigned')}
          />
          <Fact label="Sites" value={`${siteCount} ${siteCount === 1 ? 'location' : 'locations'}`} />
        </div>
      </CardContent>
    </Card>
  );
}
