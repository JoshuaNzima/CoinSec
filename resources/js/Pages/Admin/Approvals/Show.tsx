import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { safeRoute } from '@/utils/route';
import { showConfirm, showPrompt } from '@/Components/ui/dialog-service';



function getStatusBadgeClassName(status: string) {
  switch (status) {
    case 'approved':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200';
    case 'rejected':
      return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200';
    default:
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200';
  }
}

interface ExpenseLite {
  id: number;
  description?: string | null;
  amount?: number | null;
  category?: string | null;
  expense_date?: string | null;
}

interface Approval {
  id: number;
  status: 'pending' | 'approved' | 'rejected';
  stage?: number | null;
  comments?: string | null;
  expense?: ExpenseLite | null;
  approver?: { id: number; name: string } | null;
  created_at?: string;
}

interface Props {
  approval: Approval;
}

export default function AdminApprovalsShow({ approval }: Props) {
  const doApprove = async () => {
    if (!await showConfirm('Approve this requisition?')) return;
    router.post(safeRoute('admin.approvals.approve', approval.id));
  };
  const doReject = async () => {
    const reason = await showPrompt('Reason (optional)') || '';
    if (!await showConfirm('Reject this requisition?')) return;
    router.post(safeRoute('admin.approvals.reject', approval.id), { comments: reason });
  };

  return (
    <AuthenticatedLayout header={`Approval #${approval.id}`}>
      <Head title={`Approval #${approval.id}`} />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader
          title={`Approval #${approval.id}`}
          description="Review the request details and record an approval decision."
          actions={
            <Button asChild variant="outline">
              <Link href={safeRoute('admin.approvals.index')}>Back to approvals</Link>
            </Button>
          }
        />
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Request details</CardTitle>
            <CardDescription>Approval status and request information.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800/70">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Status</dt>
                <dd className="mt-2">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusBadgeClassName(approval.status)}`}>
                    {approval.status}
                  </span>
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800/70">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Stage</dt>
                <dd className="mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100">{approval.stage ?? '-'}</dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800/70">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Approver</dt>
                <dd className="mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {approval.approver?.name ?? '-'}
                </dd>
              </div>
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800/70">
                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Amount</dt>
                <dd className="mt-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {approval.expense?.amount ?? '-'}
                </dd>
              </div>
            </dl>
            {approval.expense?.description && (
              <section className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Description</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                  {approval.expense.description}
                </p>
              </section>
            )}
            {approval.comments && (
              <section className="border-t border-gray-200 pt-5 dark:border-gray-800">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Comments</h3>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                  {approval.comments}
                </p>
              </section>
            )}
          </CardContent>
          {approval.status === 'pending' && (
            <CardContent className="flex flex-col justify-end gap-2 border-t border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950 sm:flex-row">
              <Button type="button" onClick={doApprove}>Approve</Button>
              <Button type="button" variant="destructive" onClick={doReject}>Reject</Button>
            </CardContent>
          )}
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
