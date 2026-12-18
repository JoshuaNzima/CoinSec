import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ShiftForm from '@/Components/ShiftForm';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

interface Props {
  guards?: Array<{ id: number; name: string }>;
  sites?: Array<{ id: number; name: string }>;
}

export default function Create({ guards = [], sites = [] }: Props) {
  return (
    <AuthenticatedLayout>
      <Head title="Create Shift" />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader title="Create Shift" />
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none sm:p-6">
          <ShiftForm guards={guards} sites={sites} />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
