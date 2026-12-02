import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function ReportsManage() {
  return (
    <AuthenticatedLayout header="Reports">
      <Head title="Super Admin • Manage Reports" />
      <PageContainer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <SuperAdminPageHeader
            title="Report Management"
            description="Access consolidated reports, activity logs and system insights."
            iconName="BarChart3"
            eyebrow="INTELLIGENCE"
            actions={
              <Button variant="outline" asChild>
                <Link href={safeRoute('superadmin.reports.index')}>
                  <IconMapper name="ArrowLeft" className="mr-2" />
                  Back
                </Link>
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SuperAdminActionCard
              title="All reports"
              description="Explore consolidated reports and performance analytics."
              iconName="BarChart2"
              href={safeRoute('reports.unified')}
              category="INTELLIGENCE"
            />
            <SuperAdminActionCard
              title="Activity logs"
              description="Review events and operational history."
              iconName="Clock"
              href={safeRoute('reports.activity-logs')}
              category="OVERSIGHT"
            />
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
