import React from 'react';
import { safeRoute } from '@/utils/route';
import { Link } from '@inertiajs/react';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import type { ReconciliationPayment } from './types';

interface ReconciliationTableProps {
  payments: ReconciliationPayment[];
  busyId: number | null;
  onVerify: (payment: ReconciliationPayment) => void;
  onOverride: (payment: ReconciliationPayment, mode: 'paid' | 'failed') => void;
}

const STATUS_STYLES: Record<string, string> = {
  success: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

function statusClass(status: string | null): string {
  if (!status) {
    return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200';
  }

  return STATUS_STYLES[status.toLowerCase()] ?? 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200';
}

function StatusBadge({ status }: { status: string | null }) {
  if (!status) {
    return <span className="text-gray-400 dark:text-gray-500">-</span>;
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass(status)}`}
    >
      {status}
    </span>
  );
}

function Actions({
  payment,
  busy,
  onVerify,
  onOverride,
}: {
  payment: ReconciliationPayment;
  busy: boolean;
  onVerify: (payment: ReconciliationPayment) => void;
  onOverride: (payment: ReconciliationPayment, mode: 'paid' | 'failed') => void;
}) {
  const status = (payment.gateway_status ?? '').toLowerCase();
  const canVerify = Boolean(payment.gateway_reference || payment.gateway_transaction_id);

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {canVerify && status !== 'success' && (
        <button
          type="button"
          onClick={() => onVerify(payment)}
          disabled={busy}
          className="px-3 py-1.5 rounded-md bg-coin-700 text-white text-xs font-medium hover:bg-coin-600 disabled:opacity-50"
        >
          {busy ? 'Verifying…' : 'Verify now'}
        </button>
      )}

      {status !== 'success' && (
        <button
          type="button"
          onClick={() => onOverride(payment, 'paid')}
          disabled={busy}
          className="px-3 py-1.5 rounded-md bg-green-600 text-white text-xs font-medium hover:bg-green-700 disabled:opacity-50"
        >
          Mark paid
        </button>
      )}

      {status !== 'failed' && (
        <button
          type="button"
          onClick={() => onOverride(payment, 'failed')}
          disabled={busy}
          className="px-3 py-1.5 rounded-md border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/20 disabled:opacity-50"
        >
          Mark failed
        </button>
      )}
    </div>
  );
}

export default function ReconciliationTable({ payments, busyId, onVerify, onOverride }: ReconciliationTableProps) {
  if (payments.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
        No gateway payments match these filters.
      </div>
    );
  }

  return (
    <>
      {/* Mobile cards */}
      <div className="lg:hidden divide-y divide-gray-100 dark:divide-gray-800">
        {payments.map((payment) => (
          <div key={payment.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Link
                  href={safeRoute('finance.invoices.show', payment.invoice_id)}
                  className="font-medium text-coin-700 dark:text-coin-200 hover:underline"
                >
                  {payment.invoice?.invoice_number ?? `Invoice #${payment.invoice_id}`}
                </Link>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {payment.invoice?.client_name ?? 'Unknown client'}
                </p>
              </div>
              <StatusBadge status={payment.gateway_status} />
            </div>

            <div className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
              <div className="flex justify-between gap-3">
                <span>Amount</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  {formatCurrencyMWK(Number(payment.amount))}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Gateway</span>
                <span className="capitalize">{payment.gateway_name ?? '-'}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>Date</span>
                <span>{formatDateMW(payment.created_at)}</span>
              </div>
              {payment.gateway_reference && (
                <div className="flex justify-between gap-3">
                  <span>Reference</span>
                  <span className="break-all text-right">{payment.gateway_reference}</span>
                </div>
              )}
            </div>

            <Actions payment={payment} busy={busyId === payment.id} onVerify={onVerify} onOverride={onOverride} />
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Created
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Invoice
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Gateway
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Reference
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Status
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Amount
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {payments.map((payment) => (
              <tr key={payment.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                  {formatDateMW(payment.created_at)}
                </td>
                <td className="px-4 py-3 text-sm">
                  <Link
                    href={safeRoute('finance.invoices.show', payment.invoice_id)}
                    className="font-medium text-coin-700 dark:text-coin-200 hover:underline"
                  >
                    {payment.invoice?.invoice_number ?? `#${payment.invoice_id}`}
                  </Link>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {payment.invoice?.client_name ?? 'Unknown client'}
                  </p>
                </td>
                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 capitalize">
                  {payment.gateway_name ?? '-'}
                </td>
                <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                  <div className="flex flex-col">
                    <span className="break-all">{payment.gateway_reference ?? '-'}</span>
                    {payment.gateway_transaction_id && (
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        ID: {payment.gateway_transaction_id}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm">
                  <StatusBadge status={payment.gateway_status} />
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-gray-900 dark:text-gray-100 text-right whitespace-nowrap">
                  {formatCurrencyMWK(Number(payment.amount))}
                </td>
                <td className="px-4 py-3">
                  <Actions payment={payment} busy={busyId === payment.id} onVerify={onVerify} onOverride={onOverride} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
