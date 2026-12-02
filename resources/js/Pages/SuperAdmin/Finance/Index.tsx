import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function FinanceIndex() {
  const cards = [
    {
      title: 'Manage Finance',
      description: 'Open approvals, requisition and finance tools.',
      iconName: 'Wrench',
      href: safeRoute('superadmin.finance.manage'),
    },
    {
      title: 'Requisitions',
      description: 'Review spending requests and purchasing activity.',
      iconName: 'ClipboardList',
      href: safeRoute('requisitions.index'),
    },
    {
      title: 'Control Room',
      description: 'Open live operations and attendance monitoring.',
      iconName: 'Monitor',
      href: safeRoute('control-room.dashboard'),
    },
    {
      title: 'Settings',
      description: 'Configure payroll and finance defaults.',
      iconName: 'Settings',
      href: safeRoute('superadmin.settings'),
    },
  ];

  return (
    <AuthenticatedLayout header="Finance">
      <Head title="Super Admin • Finance" />
      <PageContainer>
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SuperAdminPageHeader
            title="Finance Overview"
            description="Approvals, payroll operations and spending oversight."
            iconName="Wallet"
            eyebrow="FINANCE"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <SuperAdminActionCard key={i} {...c} />
            ))}
          </div>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Audit & approvals</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Jump directly into review and tracking workflows.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <SuperAdminActionCard
                title="Approvals"
                description="Review submitted requests and finance approvals."
                iconName="CheckCircle2"
                href={safeRoute('admin.approvals.index')}
                category="REVIEW"
              />
              <SuperAdminActionCard
                title="Audit trail"
                description="Inspect tracked finance and administrative changes."
                iconName="Search"
                href={safeRoute('superadmin.audit')}
                category="OVERSIGHT"
              />
              <SuperAdminActionCard
                title="System logs"
                description="Investigate recent application activity."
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
