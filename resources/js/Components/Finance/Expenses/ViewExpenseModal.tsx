import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { router } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import type { Expense, ExpenseRouteNames } from './types';
import { approvalStageLabel, humanize, humanizeStatus } from './types';
import { showPrompt } from '@/Components/ui/dialog-service';


interface Props {
  open: boolean;
  onClose: () => void;
  expense: Expense;
  currentUserId?: number;
  routeNames: ExpenseRouteNames;
}

const STATUS_BADGES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
};

function formatDate(value: string): string {
  return formatDateMW('en-MW', value);
}

function Spinner() {
  return (
    <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export default function ViewExpenseModal({ open, onClose, expense, currentUserId, routeNames }: Props) {
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');

  const setLoadingFor = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const postAction = (key: string, routeName: string, payload: { reason?: string } = {}) => {
    setLoadingFor(key, true);
    setError('');
    router.post(safeRoute(routeName, expense.id), payload, {
      onSuccess: () => onClose(),
      onFinish: () => setLoadingFor(key, false),
      onError: (errs) => setError((Object.values(errs)[0] as string) || `Failed to ${key}`),
    });
  };

  const badgeClass = STATUS_BADGES[expense.status] || 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  const busy = Object.values(loading).some(Boolean);
  const canResubmit = expense.status === 'rejected' && !!currentUserId && currentUserId === expense.user?.id;

  return (
    <Modal show={open} onClose={onClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Requisition #{expense.id}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          aria-label="Close"
        >
          <span className="sr-only">Close</span>
          <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      <div className="px-6 py-4 bg-white dark:bg-gray-900 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Amount</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatCurrencyMWK(expense.amount)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Status</p>
            <span className={`inline-flex mt-1 px-2 py-1 rounded text-xs font-medium ${badgeClass}`}>
              {humanizeStatus(expense.status)}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Category</p>
            <p className="text-sm text-gray-900 dark:text-gray-100">{humanize(expense.category)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Date</p>
            <p className="text-sm text-gray-900 dark:text-gray-100">{formatDate(expense.expense_date)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Budget</p>
            <p className="text-sm text-gray-900 dark:text-gray-100">{expense.budget?.name ?? 'Unassigned'}</p>
          </div>
          {expense.requisition && (
            <div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Linked requisition</p>
              <p className="text-sm text-gray-900 dark:text-gray-100">{expense.requisition.title}</p>
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Payment Method</p>
            <p className="text-sm text-gray-900 dark:text-gray-100">{humanizeStatus(expense.payment_method)}</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Submitted By</p>
            <p className="text-sm text-gray-900 dark:text-gray-100">{expense.user?.name}</p>
          </div>
        </div>

        {expense.description && (
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Description</p>
            <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-800 rounded px-3 py-2">
              {expense.description}
            </p>
          </div>
        )}

        {expense.notes && (
          <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Notes</p>
            <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-800 rounded px-3 py-2 whitespace-pre-wrap">
              {expense.notes}
            </p>
          </div>
        )}
      </div>

      <div className="px-6 py-3 bg-gray-50 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-600 dark:text-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <span>
            Status:{' '}
            {expense.status === 'pending'
              ? 'Pending approval'
              : expense.status === 'approved'
                ? 'Approved'
                : 'Rejected'}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-200 dark:bg-gray-900 text-gray-700 dark:text-gray-200">
            Stage: {approvalStageLabel(expense.approval_stage)}
          </span>
        </div>

        {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}

        <div className="flex items-center gap-2">
          {expense.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => postAction('approve', routeNames.approve)}
                disabled={loading.approve}
                className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium disabled:opacity-60 flex items-center gap-2"
              >
                {loading.approve && <Spinner />}
                {loading.approve ? 'Approving...' : 'Approve'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const reason = await showPrompt('Rejection reason (optional)') || '';
                  postAction('reject', routeNames.reject, { reason });
                }}
                disabled={loading.reject}
                className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-medium disabled:opacity-60 flex items-center gap-2"
              >
                {loading.reject && <Spinner />}
                {loading.reject ? 'Rejecting...' : 'Reject'}
              </button>
            </>
          )}
          {canResubmit && (
            <button
              type="button"
              onClick={() => postAction('resubmit', routeNames.resubmit)}
              disabled={loading.resubmit}
              className="px-3 py-1.5 rounded bg-coin-700 hover:bg-coin-600 text-white font-medium disabled:opacity-60 flex items-center gap-2"
            >
              {loading.resubmit && <Spinner />}
              {loading.resubmit ? 'Resubmitting...' : 'Resubmit'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-3 py-1.5 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-100 disabled:opacity-60"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
