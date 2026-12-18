import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function HRManage() {
  return (
    <AuthenticatedLayout header="HR">
      <Head title="Super Admin • Manage HR" />
      <PageContainer>
          <SuperAdminPageHeader
            title="Workforce Management"
            description="Manage users, roles, guards and drivers."
            iconName="Users2"
            eyebrow="WORKFORCE"
            actions={
              <Button variant="outline" asChild>
                <Link href={safeRoute('superadmin.hr.index')}>
                  <IconMapper name="ArrowLeft" className="mr-2" />
                  Back
                </Link>
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SuperAdminActionCard
              title="Users"
              description="Manage system accounts and access."
              iconName="Users2"
              href={safeRoute('admin.users.index')}
              category="IDENTITY"
            />
            <SuperAdminActionCard
              title="Roles & permissions"
              description="Manage platform roles and capabilities."
              iconName="Key"
              href={safeRoute('superadmin.roles.index')}
              category="ACCESS CONTROL"
            />
            <SuperAdminActionCard
              title="Guards"
              description="Review guard profiles and assignments."
              iconName="ShieldCheck"
              href={safeRoute('superadmin.guards')}
              category="FIELD WORKFORCE"
            />
            <SuperAdminActionCard
              title="Drivers"
              description="Manage driver records and field coverage."
              iconName="Truck"
              href={safeRoute('superadmin.drivers')}
              category="FIELD WORKFORCE"
            />
          </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
