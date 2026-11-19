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
      <PageContainer>
        <PageHeader title={'Edit'} />

        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="mb-6">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Edit Shift</h1>
            </div>

            <div className="bg-white dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 shadow-sm shadow-black/5 dark:shadow-none rounded-lg">
              <div className="p-4 sm:p-6">
                <ShiftForm shift={shift} guards={guards} sites={sites} />
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
