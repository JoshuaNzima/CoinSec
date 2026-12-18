import React from 'react';
import { Head } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import SiteGuardsCard from '@/Pages/Client/Partials/SiteGuardsCard';
import type { ClientGuardsPageProps } from '@/types/clientPortalGuards';

/** Zeroed prop bag, used when the signed-in user has no linked client. */
const EMPTY_PROPS: ClientGuardsPageProps = {
  auth: { user: { id: 0, name: '', email: '' } },
  client: null,
  sites: [],
  totals: { sites: 0, assigned: 0, relievers: 0 },
};

export default function ClientGuards(props: Partial<ClientGuardsPageProps>) {
  const { auth, client, sites, totals } = { ...EMPTY_PROPS, ...props };

  if (!client) {
    return (
      <ClientLayout title="My Guards" user={auth?.user}>
        <Head title="My Guards" />

        <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
          <ClientPageHeader title="My Guards" subtitle="The team protecting your sites" icon="ShieldCheck" />

          <div className="client-page-content mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            <Card className="flex flex-col items-center gap-4 rounded-2xl border-gray-200/80 p-6 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:p-8 sm:text-left">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900/50">
                <IconMapper name="AlertCircle" size={26} />
              </span>
              <div>
                <h3 className="text-lg font-semibold text-gray-950 dark:text-white">No client account linked</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  Your account is not linked to a client yet. Please contact support for assistance.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </ClientLayout>
    );
  }

  const hasAnyGuards = totals.assigned + totals.relievers > 0;

  return (
    <ClientLayout title="My Guards" user={auth?.user}>
      <Head title="My Guards" />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="My Guards"
          subtitle="The security personnel assigned to and covering your sites"
          icon="ShieldCheck"
        />

        <div className="client-page-content mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {/* Overview */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            {[
              {
                label: 'Protected sites',
                value: totals.sites,
                detail: 'Active locations',
                icon: 'Building',
                tone: 'blue',
              },
              {
                label: 'Assigned guards',
                value: totals.assigned,
                detail: 'Permanent team',
                icon: 'UserCheck',
                tone: 'emerald',
              },
              {
                label: 'Relievers',
                value: totals.relievers,
                detail: 'Covering your sites',
                icon: 'Users',
                tone: 'cyan',
              },
            ].map((stat) => (
              <Card
                key={stat.label}
                className="flex items-center gap-3 rounded-2xl border-gray-200/80 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-4"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    stat.tone === 'blue'
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900/50'
                      : stat.tone === 'emerald'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900/50'
                        : 'bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-100 dark:bg-cyan-950/40 dark:text-cyan-300 dark:ring-cyan-900/50'
                  }`}
                >
                  <IconMapper name={stat.icon} size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block text-2xl font-bold leading-none tracking-tight text-gray-950 dark:text-white">
                    {stat.value}
                  </span>
                  <span className="mt-1 block truncate text-sm font-semibold text-gray-800 dark:text-gray-100">
                    {stat.label}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">{stat.detail}</span>
                </span>
              </Card>
            ))}
          </div>

          {/* Per-site coverage */}
          {sites.length > 0 ? (
            <div>
              <div className="mb-3 flex items-end justify-between gap-3 sm:mb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-800 dark:text-red-300">
                    Your team
                  </p>
                  <h2 className="mt-1 text-lg font-bold tracking-tight text-gray-950 dark:text-white">
                    Coverage by site
                  </h2>
                </div>
                <span className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                  {sites.length} {sites.length === 1 ? 'site' : 'sites'}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-tour="site-coverage">
                {sites.map((site) => (
                  <SiteGuardsCard key={site.id} site={site} />
                ))}
              </div>
            </div>
          ) : (
            <Card className="flex flex-col items-center gap-4 rounded-2xl border-gray-200/80 p-6 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:p-8 sm:text-left">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900/50">
                <IconMapper name="Building" size={24} />
              </span>
              <div>
                <h2 className="font-semibold text-gray-950 dark:text-white">No active sites to show</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Site coverage will appear here once your locations are active.
                </p>
              </div>
            </Card>
          )}

          {!hasAnyGuards && sites.length > 0 && (
            <Card className="flex items-start gap-3 rounded-2xl border-blue-200/80 bg-blue-50/70 p-4 shadow-sm dark:border-blue-900/50 dark:bg-blue-950/20 sm:p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 ring-1 ring-inset ring-blue-100 dark:bg-gray-900 dark:text-blue-300 dark:ring-blue-900/50">
                <IconMapper name="Info" size={19} />
              </span>
              <p className="pt-0.5 text-sm leading-relaxed text-blue-950 dark:text-blue-100">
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
