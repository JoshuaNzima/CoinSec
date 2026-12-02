import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ComingSoon from '@/Components/Shared/ComingSoon';
import type { PageProps } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import HRPageHeader from '@/Components/HR/HRPageHeader';


type ArchivedProps = PageProps<Record<string, never>>;

export default function Archived() {
  const { auth } = usePage<ArchivedProps>().props;
  return (
    <AuthenticatedLayout header="Archived Guards" user={auth?.user}>
      <Head title="Archived Guards" />
      <PageContainer>
        <HRPageHeader title="Archived Employees" description="Review records of employees who have left the organization." />
      <ComingSoon
        title="Archived Guards"
        description="View records of guards who have exited the organization, including resignation and termination details."
      />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
