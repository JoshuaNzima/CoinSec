import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ComingSoon from '@/Components/Shared/ComingSoon';
import type { PageProps } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


type ArchivedProps = PageProps<Record<string, never>>;

export default function Archived() {
  const { auth } = usePage<ArchivedProps>().props;
  return (
    <AuthenticatedLayout header="Archived Guards" user={auth?.user}>
      <Head title="Archived Guards" />
      <PageContainer>
        <PageHeader title={"Archived Guards"} />
      <ComingSoon
        title="Archived Guards"
        description="View records of guards who have exited the organization, including resignation and termination details."
      />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
