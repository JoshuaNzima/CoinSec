import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { Check, Pencil, X } from 'lucide-react';

interface CommissionSplit {
  id: number;
  percentage: number;
  amount: number;
  role: string;
  user: { name: string; email: string } | null;
}

interface Commission {
  id: number;
  total_amount: number;
  source: string;
  description: string | null;
  notes: string | null;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  created_at: string;
  approved_at: string | null;
  paid_at: string | null;
  client: { name: string } | null;
  splits: CommissionSplit[];
  approver: { name: string } | null;
  payer: { name: string } | null;
}

interface CommissionShowProps extends PageProps {
  commission: Commission;
}

const sourceLabels: Record<string, string> = {
  client_acquisition: 'Client acquisition',
  contract_renewal: 'Contract renewal',
  upsell: 'Upsell',
};

export default function CommissionsShow() {
  const { commission } = usePage<CommissionShowProps>().props;

  const transition = (action: 'approve' | 'pay' | 'reject') => {
    const routeName =
      action === 'approve'
        ? 'admin.business-dev.commissions.approve'
        : action === 'pay'
          ? 'admin.business-dev.commissions.pay'
          : 'admin.business-dev.commissions.reject';
    router.post(safeRoute(routeName, commission.id), {}, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Commission details">
      <Head title={`Commission #${commission.id}`} />
      <PageContainer>
        <PageHeader
          title={`Commission #${commission.id}`}
          description={`${commission.client?.name ?? 'Unknown client'} · ${sourceLabels[commission.source] ?? commission.source}`}
          actions={
            <>
              {commission.status !== 'paid' && (
                <Button asChild variant="outline">
                  <Link href={safeRoute('admin.business-dev.commissions.edit', commission.id)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline">
                <Link href={safeRoute('admin.business-dev.commissions.index')}>Back to commissions</Link>
              </Button>
            </>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Allocation details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Client</p>
                  <p className="font-medium">{commission.client?.name ?? 'Unknown client'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total amount</p>
                  <p className="font-medium">{formatCurrencyMWK(commission.total_amount)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="font-medium">{formatDateMW('en-MW', commission.created_at)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={commission.status === 'paid' ? 'default' : 'secondary'} className="mt-1 capitalize">
                    {commission.status}
                  </Badge>
                </div>
              </div>

              {commission.description && (
                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="mt-1">{commission.description}</p>
                </div>
              )}

              <div className="overflow-x-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium">Team member</th>
                      <th className="px-4 py-3 font-medium">Role</th>
                      <th className="px-4 py-3 text-right font-medium">Share</th>
                      <th className="px-4 py-3 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commission.splits.map((split) => (
                      <tr key={split.id} className="border-t">
                        <td className="px-4 py-3">{split.user?.name ?? 'Unknown user'}</td>
                        <td className="px-4 py-3 capitalize">{split.role}</td>
                        <td className="px-4 py-3 text-right">{Number(split.percentage).toFixed(2)}%</td>
                        <td className="px-4 py-3 text-right">{formatCurrencyMWK(split.amount)}</td>
                      </tr>
                    ))}
                    {commission.splits.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                          No allocations are recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workflow</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {commission.approver && (
                <p className="text-sm">
                  Approved by <span className="font-medium">{commission.approver.name}</span>
                  {commission.approved_at && ` · ${formatDateMW('en-MW', commission.approved_at)}`}
                </p>
              )}
              {commission.payer && (
                <p className="text-sm">
                  Paid by <span className="font-medium">{commission.payer.name}</span>
                  {commission.paid_at && ` · ${formatDateMW('en-MW', commission.paid_at)}`}
                </p>
              )}
              {commission.status === 'pending' && (
                <>
                  <Button className="w-full" onClick={() => transition('approve')}>
                    <Check className="mr-2 h-4 w-4" />
                    Approve commission
                  </Button>
                  <Button className="w-full" variant="outline" onClick={() => transition('reject')}>
                    <X className="mr-2 h-4 w-4" />
                    Reject commission
                  </Button>
                </>
              )}
              {commission.status === 'approved' && (
                <Button className="w-full" onClick={() => transition('pay')}>
                  Mark as paid
                </Button>
              )}
              {commission.notes && (
                <div className="rounded-md bg-muted p-3">
                  <p className="text-sm font-medium">Notes</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{commission.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
