import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function AssetsManage() {
  return (
    <AuthenticatedLayout header="Assets">
      <Head title="Super Admin • Manage Assets" />
      <PageContainer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <SuperAdminPageHeader
            title="Manage Assets"
            description="Vehicles, equipment and handover operations."
            iconName="Boxes"
            eyebrow="OPERATIONS"
            actions={
              <Button variant="outline" asChild>
                <Link href={safeRoute('superadmin.assets.index')}>
                  <IconMapper name="ArrowLeft" className="mr-2" />
                  Back
                </Link>
              </Button>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SuperAdminActionCard
              title="Vehicles"
              description="Review and manage the company vehicle fleet."
              iconName="Car"
              href={safeRoute('assets.vehicles.index')}
              category="FLEET"
            />
            <SuperAdminActionCard
              title="Equipment"
              description="Track issued equipment and inventory records."
              iconName="Package"
              href={safeRoute('assets.equipment.index')}
              category="INVENTORY"
            />
            <SuperAdminActionCard
              title="Handovers"
              description="Review asset transfers and custody history."
              iconName="Hand"
              href={safeRoute('assets.handovers.index')}
              category="CUSTODY"
            />
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
