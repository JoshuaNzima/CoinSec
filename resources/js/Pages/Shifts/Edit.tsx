import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ShiftForm from '@/Components/ShiftForm';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

interface ShiftOption {
  id: number;
  name: string;
  guard_type?: 'permanent' | 'standby' | 'reliever' | string;
}

interface EditProps {
  shift: {
    id: number;
    guard_id?: number;
    client_site_id?: number;
    date?: string;
    start_time?: string;
    end_time?: string;
    shift_type?: 'day' | 'night';
    instructions?: string | null;
    status?: 'scheduled' | 'completed' | 'cancelled';
  };
  guards: ShiftOption[];
  sites: ShiftOption[];
}

export default function ShiftEdit({ shift, guards, sites }: EditProps) {
  return (
    <AuthenticatedLayout>
      <Head title="Edit Shift" />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader title="Edit Shift" />
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none sm:p-6">
          <ShiftForm shift={shift} guards={guards} sites={sites} />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
