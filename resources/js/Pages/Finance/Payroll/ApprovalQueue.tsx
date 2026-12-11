import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmptyState from '@/Components/ui/empty-state';
import { Card, CardContent } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import type { PageProps } from '@/types';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import { safeRoute } from '@/utils/route';

interface PayrollApprovalRun {
  id: number;
  period_start: string;
  period_end: string;
  payroll_group_label?: string;
  gross_total: string;
  net_total: string;
  entries_count: number;
  creator?: { name: string } | null;
}

interface ApprovalQueueProps extends PageProps {
  runs: {
    data: PayrollApprovalRun[];
    current_page: number;
    last_page: number;
    per_page: number;
    from: number | null;
    to: number | null;
    total: number;
  };
  approvalStatus: 'awaiting_hr' | 'awaiting_admin';
}

export default function PayrollApprovalQueue() {
  const { auth, runs, approvalStatus } = usePage<ApprovalQueueProps>().props;
  const isAdminReview = approvalStatus === 'awaiting_admin';

  return (
    <AuthenticatedLayout header="Payroll Approvals" user={auth?.user}>
      <Head title="Payroll Approvals" />
      <PageContainer>
        <PageHeader
          title={isAdminReview ? 'Final payroll review' : 'HR payroll review'}
          description={
            isAdminReview
              ? 'Review payrolls signed by HR before final Admin sign-off.'
              : 'Verify payrolls signed by Finance. Return incorrect runs with a reason or sign them on to Admin.'
          }
        />
        {runs.data.length === 0 ? (
          <EmptyState
            title="No payrolls awaiting review"
            description="Payrolls sent to your approval stage will appear here."
            variant="card"
          />
        ) : (
          <div className="space-y-3">
            {runs.data.map((run) => (
              <Card key={run.id}>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                      Payroll run #{run.id} · {run.payroll_group_label ?? 'All groups'}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      {formatDateMW('en-MW', run.period_start)} – {formatDateMW('en-MW', run.period_end)}
                      {' · '}
                      {run.entries_count} payees
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                      Net total: {formatCurrencyMWK(Number(run.net_total))}
                      {run.creator?.name ? ` · Prepared by ${run.creator.name}` : ''}
                    </p>
                  </div>
                  <Link
                    href={safeRoute('hr.payroll.approvals.show', { payroll: run.id })}
                    className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
                  >
                    Review payroll
                  </Link>
                </CardContent>
              </Card>
            ))}
            <Pagination
              currentPage={runs.current_page}
              lastPage={runs.last_page}
              perPage={runs.per_page}
              from={runs.from ?? 0}
              to={runs.to ?? 0}
              total={runs.total}
              baseUrl={safeRoute('hr.payroll.approvals.index')}
            />
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
