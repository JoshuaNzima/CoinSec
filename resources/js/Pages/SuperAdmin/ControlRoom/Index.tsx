import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function ControlRoomIndex() {
  const cards = [
    {
      title: 'Manage Control Room',
      description: 'Configure operational workspaces and zones.',
      iconName: 'Wrench',
      href: safeRoute('superadmin.control-room.manage'),
    },
    {
      title: 'Live Dashboard',
      description: 'Monitor current incidents and service status.',
      iconName: 'Activity',
      href: safeRoute('control-room.dashboard'),
    },
    {
      title: 'Monitoring',
      description: 'Track live site and guard operations.',
      iconName: 'Monitor',
      href: safeRoute('control-room.monitoring'),
    },
    {
      title: 'Incidents',
      description: 'Review active and resolved incidents.',
      iconName: 'AlertTriangle',
      href: safeRoute('control-room.incidents.index'),
    },
    {
      title: 'Alerts',
      description: 'Inspect control room alerts and escalations.',
      iconName: 'Bell',
      href: safeRoute('control-room.alerts'),
    },
    {
      title: 'Shift Setup',
      description: 'Review roster patterns and shift coverage.',
      iconName: 'Clock',
      href: safeRoute('control-room.roster.patterns.index'),
    },
    {
      title: 'Zones',
      description: 'Manage operational zones and assignments.',
      iconName: 'MapPin',
      href: safeRoute('control-room.zones.index'),
    },
  ];

  return (
    <AuthenticatedLayout header="Control Room">
      <Head title="Super Admin • Control Room" />
      <PageContainer>
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SuperAdminPageHeader
            title="Control Room"
            description="Live monitoring, incident response and operational coordination."
            iconName="Monitor"
            eyebrow="OPERATIONS"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <SuperAdminActionCard key={i} {...c} />
            ))}
          </div>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Live operations</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Open live data, scan activity and system reporting.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SuperAdminActionCard
                title="Live scans"
                description="Review current scan events."
                iconName="Scan"
                href={safeRoute('control-room.live.scans')}
                category="LIVE DATA"
              />
              <SuperAdminActionCard
                title="Attendance"
                description="Monitor live attendance activity."
                iconName="Clock"
                href={safeRoute('control-room.live.attendance')}
                category="LIVE DATA"
              />
              <SuperAdminActionCard
                title="Live alerts"
                description="Open active operational alerts."
                iconName="Bell"
                href={safeRoute('control-room.live.alerts')}
                category="LIVE DATA"
              />
              <SuperAdminActionCard
                title="Live statistics"
                description="Review current operational metrics."
                iconName="BarChart2"
                href={safeRoute('control-room.live.stats')}
                category="LIVE DATA"
              />
              <SuperAdminActionCard
                title="Audit trail"
                description="Review control room administration activity."
                iconName="Search"
                href={safeRoute('superadmin.audit')}
                category="OVERSIGHT"
              />
              <SuperAdminActionCard
                title="System logs"
                description="Inspect recent application events."
                iconName="FileText"
                href={safeRoute('superadmin.logs')}
                category="OVERSIGHT"
              />
            </div>
          </section>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
