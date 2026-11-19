import React from 'react';
import { formatCurrencyMWK } from '@/Components/format';
import type { ReconciliationPayment } from './types';

interface OverrideModalProps {
  open: boolean;
  mode: 'paid' | 'failed';
  payment: ReconciliationPayment | null;
  processing: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

const COPY = {
  paid: {
    title: 'Mark payment as paid',
    description:
      'This records the gateway payment as settled and marks the linked invoice as paid. Use only when the funds have actually been received.',
    confirm: 'Mark as paid',
    buttonClass: 'bg-green-600 hover:bg-green-700',
  },
  failed: {
    title: 'Mark payment as failed',
    description:
      'This records the gateway payment as failed. The invoice is left untouched so it can still be collected.',
    confirm: 'Mark as failed',
    buttonClass: 'bg-red-600 hover:bg-red-700',
  },
} as const;

export default function OverrideModal({ open, mode, payment, processing, onCancel, onConfirm }: OverrideModalProps) {
  const [reason, setReason] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setReason('');
    }
  }, [open, mode, payment?.id]);

  if (!open || !payment) {
    return null;
  }

  const copy = COPY[mode];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">{copy.title}</h2>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">{copy.description}</p>

          <div className="bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Invoice:</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {payment.invoice?.invoice_number ?? `#${payment.invoice_id}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Amount:</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {formatCurrencyMWK(Number(payment.amount))}
              </span>
            </div>
            {payment.gateway_reference && (
              <div className="flex justify-between gap-4">
                <span className="text-gray-600 dark:text-gray-400">Reference:</span>
                <span className="font-medium text-gray-900 dark:text-gray-100 break-all text-right">
                  {payment.gateway_reference}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason (optional)</label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-coin-500 focus:border-coin-500"
              placeholder="Why are you overriding this payment?"
            />
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-800 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 font-medium disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(reason)}
            disabled={processing}
            className={`flex-1 px-4 py-2 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed ${copy.buttonClass}`}
          >
            {processing ? 'Saving…' : copy.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}
