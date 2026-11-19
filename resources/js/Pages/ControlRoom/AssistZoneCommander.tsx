import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import type { PageProps } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


export default function AssistZoneCommander() {
  const { auth } = usePage<PageProps>().props;

  return (
    <AuthenticatedLayout header="Assist Zone Commander" user={auth.user}>
      <Head title="Assist Zone Commander" />
      <PageContainer>
        <PageHeader title={"Assist Zone Commander"} />
      <div className="p-6">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Control Room · Assist Zone Commander</h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Tools to assist and append to Zone Commander activities.
        </p>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
