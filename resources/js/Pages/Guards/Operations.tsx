import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ComingSoon from '@/Components/Shared/ComingSoon';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


export default function Operations() {
  return (
    <AuthenticatedLayout header="Operations">
      <Head title="Operations" />
      <PageContainer>
        <PageHeader title={"Operations"} />
      <ComingSoon
        title="Daily Operations"
        description="Track daily guard activities, patrol routes, and operational metrics. Real-time monitoring dashboard."
      />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
