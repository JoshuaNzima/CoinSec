import React from 'react';
import { Head } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import StatCard from '@/Components/ui/StatCard';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import SiteGuardsCard from '@/Pages/Client/Partials/SiteGuardsCard';
import GuardListItem from '@/Pages/Client/Partials/GuardListItem';
import type { ClientGuardsPageProps } from '@/types/clientPortalGuards';

/** Zeroed prop bag, used when the signed-in user has no linked client. */
const EMPTY_PROPS: ClientGuardsPageProps = {
  auth: { user: { id: 0, name: '', email: '' } },
  client: null,
  sites: [],
  standbyGuards: [],
  totals: { sites: 0, assigned: 0, relievers: 0, standby: 0 },
};

export default function ClientGuards(props: Partial<ClientGuardsPageProps>) {
  const { auth, client, sites, standbyGuards, totals } = { ...EMPTY_PROPS, ...props };

  if (!client) {
    return (
      <ClientLayout title="My Guards" user={auth?.user}>
        <Head title="My Guards" />

        <div className="min-h-full bg-gray-100 dark:bg-gray-900 sm:min-h-screen sm:bg-gray-50">
          <ClientPageHeader title="My Guards" subtitle="The team protecting your sites" icon="ShieldCheck" />

          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                  <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Your account is not linked to any client. Please contact support for assistance.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </ClientLayout>
    );
  }

  const hasAnyGuards = totals.assigned + totals.relievers + totals.standby > 0;

  return (
    <ClientLayout title="My Guards" user={auth?.user}>
      <Head title="My Guards" />

      <div className="min-h-full bg-gray-100 dark:bg-gray-900 sm:min-h-screen sm:bg-gray-50">
        <ClientPageHeader
          title="My Guards"
          subtitle="The security personnel assigned to and covering your sites"
          icon="ShieldCheck"
        />

        <div className="mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {/* Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              icon={<IconMapper name="Building" size={20} />}
              title="Protected Sites"
              value={totals.sites}
              subtitle="Active sites"
              color="blue"
            />
            <StatCard
              icon={<IconMapper name="UserCheck" size={20} />}
              title="Assigned Guards"
              value={totals.assigned}
              subtitle="Across all sites"
              color="green"
            />
            <StatCard
              icon={<IconMapper name="Users" size={20} />}
              title="Relievers"
              value={totals.relievers}
              subtitle="Covering your sites"
              color="cyan"
            />
            <StatCard
              icon={<IconMapper name="UserCog" size={20} />}
              title="Standby Pool"
              value={totals.standby}
              subtitle="Ready to deploy"
              color="amber"
            />
          </div>

          {/* Standby pool */}
          {standbyGuards.length > 0 && (
            <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700" data-tour="standby">
              <div className="flex items-start gap-3 mb-4">
                <div className="p-2.5 bg-amber-100 dark:bg-amber-900/30 rounded-lg shrink-0">
                  <IconMapper name="UserCog" size={20} className="text-amber-600 dark:text-amber-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100">Standby Pool</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Additional guards on standby, ready to reinforce any of your sites at short notice.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {standbyGuards.map((guard) => (
                  <GuardListItem key={guard.id} guard={guard} role="standby" />
                ))}
              </div>
            </Card>
          )}

          {/* Per-site coverage */}
          {sites.length > 0 ? (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-3">
                Coverage by Site
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-tour="site-coverage">
                {sites.map((site) => (
                  <SiteGuardsCard key={site.id} site={site} />
                ))}
              </div>
            </div>
          ) : (
            <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
              <IconMapper name="Building" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">No active sites to show</p>
            </Card>
          )}

          {!hasAnyGuards && sites.length > 0 && (
            <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
              <IconMapper name="Info" size={32} className="mx-auto text-blue-400 mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Guard assignments for your sites are being finalised. Your account manager will confirm the team
                shortly.
              </p>
            </Card>
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
