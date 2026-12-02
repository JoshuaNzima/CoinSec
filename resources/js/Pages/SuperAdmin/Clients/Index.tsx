import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function ClientsIndex() {
  const cards = [
    {
      title: 'Manage Clients',
      description: 'Maintain client profiles and service details.',
      iconName: 'Building2',
      href: safeRoute('superadmin.clients.manage'),
    },
    {
      title: 'Manage Sites',
      description: 'Review locations and operational site details.',
      iconName: 'MapPin',
      href: safeRoute('superadmin.clients.manage'),
    },
    {
      title: 'Assignments',
      description: 'View current operational assignments.',
      iconName: 'Briefcase',
      href: safeRoute('control-room.assignments.index'),
    },
  ];

  return (
    <AuthenticatedLayout header="Clients">
      <Head title="Super Admin • Clients" />
      <PageContainer>
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SuperAdminPageHeader
            title="Client Directory"
            description="Manage client accounts, sites and service access."
            iconName="Building2"
            eyebrow="CLIENTS"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <SuperAdminActionCard key={i} {...c} />
            ))}
          </div>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Import & oversight</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Shortcuts for common client administration tasks.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SuperAdminActionCard
                title="Import template"
                description="Download a prepared spreadsheet for client imports."
                iconName="FileDown"
                href={safeRoute('admin.clients.bulk-import-template')}
                category="IMPORT"
              />
              <SuperAdminActionCard
                title="Bulk import"
                description="Open the client import workflow."
                iconName="Upload"
                href={safeRoute('admin.clients.index')}
                category="IMPORT"
              />
              <SuperAdminActionCard
                title="Audit trail"
                description="Review administrative changes to client records."
                iconName="Search"
                href={safeRoute('superadmin.audit')}
                category="OVERSIGHT"
              />
            </div>
          </section>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
