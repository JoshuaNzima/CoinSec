import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function HRIndex() {
  const cards = [
    {
      title: 'Manage HR',
      description: 'Open workforce administration tools.',
      iconName: 'Wrench',
      href: safeRoute('superadmin.hr.manage'),
    },
    {
      title: 'Users',
      description: 'Manage user identities and access.',
      iconName: 'Users2',
      href: safeRoute('superadmin.users'),
    },
    {
      title: 'Roles & Permissions',
      description: 'Define role access and system capabilities.',
      iconName: 'Key',
      href: safeRoute('superadmin.roles.index'),
    },
    {
      title: 'Guards',
      description: 'Manage guard profiles and assignments.',
      iconName: 'ShieldCheck',
      href: safeRoute('superadmin.guards'),
    },
    {
      title: 'Drivers',
      description: 'Manage driver records and coverage.',
      iconName: 'Truck',
      href: safeRoute('superadmin.drivers'),
    },
    {
      title: 'Settings',
      description: 'Configure HR and workforce defaults.',
      iconName: 'Settings',
      href: safeRoute('superadmin.settings'),
    },
  ];

  return (
    <AuthenticatedLayout header="HR">
      <Head title="Super Admin • HR" />
      <PageContainer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="space-y-6">
            <SuperAdminPageHeader
              title="Human Resources"
              description="People, guard and access administration."
              iconName="Users2"
              eyebrow="WORKFORCE"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c, i) => (
                <SuperAdminActionCard key={i} {...c} />
              ))}
            </div>

            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Workforce tools</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Shortcuts for access management, onboarding and oversight.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <SuperAdminActionCard
                  title="Role administration"
                  description="Review role capabilities and permission assignments."
                  iconName="Key"
                  href={safeRoute('superadmin.roles.index')}
                  category="ACCESS CONTROL"
                />
                <SuperAdminActionCard
                  title="User administration"
                  description="Open the system user directory."
                  iconName="Users2"
                  href={safeRoute('superadmin.users')}
                  category="IDENTITY"
                />
                <SuperAdminActionCard
                  title="Supervisor QR codes"
                  description="Download QR codes for supervisor onboarding."
                  iconName="QrCode"
                  href={safeRoute('admin.qr-codes.download-bulk')}
                  category="ONBOARDING"
                />
                <SuperAdminActionCard
                  title="Audit trail"
                  description="Review changes made across workforce records."
                  iconName="Search"
                  href={safeRoute('superadmin.audit')}
                  category="OVERSIGHT"
                />
              </div>
            </section>
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
