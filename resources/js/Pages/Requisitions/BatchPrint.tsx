import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK } from '@/Components/format';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import type { PageProps } from '@/types';
import { getRequesterLabel, type UserReference } from '@/Components/Requisitions/types';

interface UserLite {
  id: number;
  name: string;
}

interface Batch {
  id: number;
  batch_date?: string | null;
  compiled_by: number;
  acknowledged_by?: number | null;
  acknowledged_at?: string | null;
  status: 'pending_ack' | 'acknowledged' | string;
  total_amount?: number | string | null;
  compiledBy?: UserLite | null;
  acknowledgedBy?: UserLite | null;
}

interface LineItem {
  id: number;
  description: string;
  category?: string | null;
  quantity: number | string;
  amount: number | string;
  status: string;
}

interface Requisition {
  id: number;
  title: string;
  amount?: number | string | null;
  requested_by: UserReference;
  requestedBy?: UserLite | null;
  approvedBy?: UserLite | null;
  created_at?: string;
  items: LineItem[];
}

type BatchPrintPageProps = PageProps & {
  batch: Batch | null;
  requisitions: Requisition[];
};

export default function BatchPrintPage() {
  const { batch, requisitions } = usePage<BatchPrintPageProps>().props;
  const rows = requisitions ?? [];
  const lineItemCount = rows.reduce((count, requisition) => count + (requisition.items?.length ?? 0), 0);
  const title = batch?.batch_date
    ? `Batch Summary - ${new Date(batch.batch_date).toLocaleDateString()}`
    : "Today's Batch Summary";

  React.useEffect(() => {
    // Give layout a tick, then open print dialog for convenience
    const t = setTimeout(() => window.print(), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <AuthenticatedLayout header={title}>
      <Head title={`Requisitions • ${title}`} />
      <PageContainer>
        <PageHeader
          title={title}
          actions={
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center rounded-md bg-coin-700 px-3 py-2 text-sm font-medium text-white hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              Print
            </button>
          }
        />

        {!batch ? (
          <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 p-4 text-center text-sm text-gray-600 dark:text-gray-300">
            No batch compiled today.
          </div>
        ) : (
          <div className="space-y-4">
            <section className="bg-white dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 rounded-lg p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Batch Date</div>
                  <div className="text-gray-900 dark:text-gray-100">
                    {batch.batch_date ? new Date(batch.batch_date).toLocaleDateString() : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Compiled By</div>
                  <div className="text-gray-900 dark:text-gray-100">
                    {batch.compiledBy?.name || `User #${batch.compiled_by}`}
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Status</div>
                  <div className="text-gray-900 dark:text-gray-100 capitalize">{batch.status.replace('_', ' ')}</div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Total Amount</div>
                  <div className="text-gray-900 dark:text-gray-100 font-semibold">
                    {formatCurrencyMWK(batch.total_amount ?? 0)}
                  </div>
                </div>
                {batch.acknowledged_at && (
                  <div className="sm:col-span-2">
                    <div className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Acknowledged</div>
                    <div className="text-gray-900 dark:text-gray-100">
                      By {batch.acknowledgedBy?.name || `User #${batch.acknowledged_by}`} on{' '}
                      {new Date(batch.acknowledged_at).toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="bg-white dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <h2 className="text-sm font-medium text-gray-900 dark:text-gray-100">Items</h2>
                <span className="text-xs text-gray-500">
                  {lineItemCount} line item{lineItemCount === 1 ? '' : 's'}
                </span>
              </div>
              {rows.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">No items.</div>
              ) : (
                <div className="divide-y divide-gray-200 dark:divide-gray-800">
                  {rows.map((requisition) => (
                    <div key={requisition.id} className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{requisition.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Requested by {getRequesterLabel(requisition.requested_by, requisition.requestedBy)}
                      </p>
                      {requisition.items?.length ? (
                        <div className="mt-2 space-y-1 pl-3">
                          {requisition.items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                              <span className="text-gray-700 dark:text-gray-300">
                                {item.description} · Qty {item.quantity} · {item.status.replace('_', ' ')}
                              </span>
                              <span className="font-medium text-gray-900 dark:text-gray-100">
                                {formatCurrencyMWK(item.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 pl-3 text-xs text-gray-500">
                          No line items recorded · Request total {formatCurrencyMWK(requisition.amount ?? 0)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
