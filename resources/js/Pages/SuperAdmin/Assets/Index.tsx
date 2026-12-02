import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function AssetsIndex() {
  const cards = [
    {
      title: 'Manage Assets',
      description: 'Open the asset operations workspace.',
      iconName: 'Wrench',
      href: safeRoute('superadmin.assets.manage'),
    },
    {
      title: 'Vehicles',
      description: 'Review and manage the vehicle fleet.',
      iconName: 'Car',
      href: safeRoute('assets.vehicles.index'),
    },
    {
      title: 'Equipment',
      description: 'Browse tracked equipment and inventory.',
      iconName: 'Package',
      href: safeRoute('assets.equipment.index'),
    },
    {
      title: 'Handovers',
      description: 'Review equipment and vehicle handovers.',
      iconName: 'Hand',
      href: safeRoute('assets.handovers.index'),
    },
    {
      title: 'Settings',
      description: 'Configure system-wide asset defaults.',
      iconName: 'Settings',
      href: safeRoute('superadmin.settings'),
    },
  ];

  return (
    <AuthenticatedLayout header="Assets">
      <Head title="Super Admin • Assets" />
      <PageContainer>
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <SuperAdminPageHeader
            title="Asset Management"
            description="Fleet, equipment and handover operations in one place."
            iconName="Boxes"
            eyebrow="OPERATIONS"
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
