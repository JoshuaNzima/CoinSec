import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ActionTile from '@/Components/ui/ActionTile';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { StatCard } from '@/Components/ui/StatCard';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import {
  certificationExpiry,
  certificationLabel,
  deploymentStatusMeta,
  expiryVariant,
  formatK9Date,
  formatK9DateTime,
} from './k9Meta';
import type { ExpiringCertification, K9Stats, UpcomingDeployment } from './types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * The K9 unit's dashboard.
 *
 * Every figure is a query, not a placeholder: the page previously rendered four
 * hardcoded zeros behind a "coming soon" notice while the backend to answer
 * them already existed. The two lists - what is coming up, and what is about to
 * lapse - are the two things an operations officer acts on, so they carry the
 * same weight as the KPI row.
 */

interface K9DashboardProps {
  stats: K9Stats;
  upcoming: UpcomingDeployment[];
  expiringCertifications: ExpiringCertification[];
  expiryWindowDays: number;
}

type Props = PageProps & K9DashboardProps;

/** The unit's four working surfaces, in the order the work tends to flow. */
const quickActions = [
  {
    title: 'Dogs',
    description: 'Roster, handlers and certifications',
    href: safeRoute('admin.business-dev.k9.dogs'),
    icon: <IconMapper name="Dog" size={20} />,
    color: 'bg-blue-600',
  },
  {
    title: 'Handlers',
    description: 'Availability and dog assignments',
    href: safeRoute('admin.business-dev.k9.handlers'),
    icon: <IconMapper name="User" size={20} />,
    color: 'bg-emerald-600',
  },
  {
    title: 'Deployments',
    description: 'Where the unit is working',
    href: safeRoute('admin.business-dev.k9.deployments'),
    icon: <IconMapper name="MapPin" size={20} />,
    color: 'bg-indigo-600',
  },
];

export default function K9Dashboard() {
  const { auth, stats, upcoming, expiringCertifications, expiryWindowDays } = usePage<Props>().props;

  const hasLapsed = (stats.certifications_expired ?? 0) > 0;

  return (
    <AuthenticatedLayout header="K9 Dashboard" user={auth.user}>
      <Head title="K9 Dashboard" />

      <PageContainer>
        <PageHeader
          title="K9 Unit"
          description="The unit's strength, its deployments and the certifications that need renewing."
        />

        <StatGrid columns={6}>
          <StatCard
            icon={<IconMapper name="Dog" size={20} />}
            title="Active dogs"
            value={stats.dogs_active || 0}
            subtitle={`${stats.dogs_total || 0} on the roster`}
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="MapPin" size={20} />}
            title="On patrol"
            value={stats.dogs_on_patrol || 0}
            subtitle="Deployed right now"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Handlers"
            value={stats.handlers_active || 0}
            subtitle={`${stats.handlers_total || 0} in the unit`}
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="CalendarClock" size={20} />}
            title="Deployments"
            value={stats.deployments_month || 0}
            subtitle="This month"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Live now"
            value={stats.deployments_active || 0}
            subtitle="Under way"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="TriangleAlert" size={20} />}
            title="Certifications due"
            value={stats.certifications_expiring || 0}
            subtitle={`Within ${expiryWindowDays} days`}
            color="rose"
          />
        </StatGrid>

        {hasLapsed ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <div className="flex items-start gap-2">
              <IconMapper name="TriangleAlert" size={18} className="mt-0.5 shrink-0" />
              <span>
                {stats.certifications_expired} certification
                {stats.certifications_expired === 1 ? ' has' : 's have'} already lapsed. Open the dog roster to renew
                them.
              </span>
            </div>
          </div>
        ) : null}

        <div>
          <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-gray-100">Quick actions</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => (
              <ActionTile
                key={action.title}
                icon={action.icon}
                title={action.title}
                description={action.description}
                href={action.href}
                color={action.color}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="ClipboardList" size={20} className="text-coin-500" />
                Coming up
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcoming.length === 0 ? (
                <EmptyState
                  size="sm"
                  title="Nothing scheduled"
                  description="Planned and active deployments appear here, soonest first."
                  icon={<IconMapper name="CalendarClock" size={24} />}
                />
              ) : (
                upcoming.map((deployment) => {
                  const status = deploymentStatusMeta(deployment.status);

                  return (
                    <div
                      key={deployment.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                          {deployment.place ?? 'Internal'}
                        </p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {[deployment.dog, deployment.handler].filter(Boolean).join(' · ') ||
                            'No dog or handler assigned'}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {formatK9DateTime(deployment.starts_at)}
                        </p>
                      </div>
                      <Badge variant={status.badge}>{status.label}</Badge>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="BadgeCheck" size={20} className="text-coin-500" />
                  Certifications lapsing
                </CardTitle>
                <Button type="button" variant="ghost" size="sm" asChild>
                  <a href={safeRoute('admin.business-dev.k9.dogs')}>
                    Dog roster
                    <IconMapper name="ArrowRight" size={14} className="ml-1.5" />
                  </a>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {expiringCertifications.length === 0 ? (
                <EmptyState
                  size="sm"
                  title="Nothing lapsing"
                  description={`No certification expires in the next ${expiryWindowDays} days.`}
                  icon={<IconMapper name="BadgeCheck" size={24} />}
                />
              ) : (
                expiringCertifications.map((certification) => {
                  const expiry = certificationExpiry(certification.expires_at);

                  return (
                    <div
                      key={certification.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                          {certificationLabel(certification.name)}
                        </p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {certification.dog ?? `Dog #${certification.dog_id}`} · expires{' '}
                          {formatK9Date(certification.expires_at)}
                        </p>
                      </div>
                      {expiry ? (
                        <Badge variant={expiryVariant(expiry.tone)}>{expiry.label}</Badge>
                      ) : (
                        <Badge variant="outline">No expiry</Badge>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
