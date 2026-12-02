import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function ReportsIndex() {
  const cards = [
    {
      title: 'Manage Reports',
      description: 'Open report administration and configuration.',
      iconName: 'Wrench',
      href: safeRoute('superadmin.reports.manage'),
    },
    {
      title: 'All Reports',
      description: 'Explore consolidated reporting and analytics.',
      iconName: 'BarChart2',
      href: safeRoute('reports.unified'),
    },
    {
      title: 'Activity Logs',
      description: 'Review recent system activity and events.',
      iconName: 'Clock',
      href: safeRoute('superadmin.logs'),
    },
  ];

  return (
    <AuthenticatedLayout header="Reports">
      <Head title="Super Admin • Reports" />
      <PageContainer>
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SuperAdminPageHeader
            title="Reports & Analytics"
            description="System-wide insight, activity and operational reporting."
            iconName="BarChart3"
            eyebrow="INTELLIGENCE"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <SuperAdminActionCard key={i} {...c} />
            ))}
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
