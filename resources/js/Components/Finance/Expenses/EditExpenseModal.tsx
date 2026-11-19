import React from 'react';
import { safeRoute } from '@/utils/route';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import type { Expense, ExpenseFormData } from './types';
import { humanize } from './types';
import BudgetSelect, { type BudgetOption } from '@/Components/Finance/BudgetSelect';

interface Props {
  open: boolean;
  onClose: () => void;
  expense: Expense;
  categories: readonly string[];
  paymentMethods: readonly string[];
  updateRouteName: string;
  budgets: BudgetOption[];
  requisitions: { id: number; title: string; budget_id: number; amount: number }[];
}

export default function EditExpenseModal({
  open,
  onClose,
  expense,
  categories,
  paymentMethods,
  updateRouteName,
  budgets,
  requisitions,
}: Props) {
  const { data, setData, put, processing, errors, reset } = useForm<ExpenseFormData>({
    amount: expense.amount.toString(),
    budget_id: expense.budget_id ? String(expense.budget_id) : '',
    requisition_id: expense.requisition_id ? String(expense.requisition_id) : '',
    category: expense.category,
    description: expense.description || '',
    expense_date: (expense.expense_date || '').slice(0, 10),
    account_id: expense.account_id ? String(expense.account_id) : '',
    payment_method: expense.payment_method,
    notes: expense.notes || '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    put(safeRoute(updateRouteName, expense.id), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const handleClose = () => {
    if (!processing) {
      onClose();
    }
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Requisition #{expense.id}</h2>
        <button
          type="button"
          onClick={handleClose}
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
      <form onSubmit={handleSubmit} className="px-6 py-4 bg-white dark:bg-gray-900 space-y-6">
        <BudgetSelect
          budgets={budgets}
          value={data.budget_id}
          onChange={(value) => {
            setData('budget_id', value);
            setData('requisition_id', '');
          }}
          error={errors.budget_id}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Related requisition (optional)
          </label>
          <select
            value={data.requisition_id}
            onChange={(event) => setData('requisition_id', event.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
          >
            <option value="">Not linked to a requisition</option>
            {requisitions
              .filter((requisition) => String(requisition.budget_id) === data.budget_id)
              .map((requisition) => (
                <option key={requisition.id} value={requisition.id}>
                  {requisition.title} · MWK {requisition.amount.toLocaleString()}
                </option>
              ))}
          </select>
          {errors.requisition_id && <p className="mt-1 text-sm text-red-600">{errors.requisition_id}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Amount *</label>
          <div className="relative">
            <span className="absolute left-3 top-2 text-gray-500 dark:text-gray-400">MWK</span>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={data.amount}
              onChange={(e) => setData('amount', e.target.value)}
              className="w-full pl-12 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
            />
          </div>
          {errors.amount && <p className="mt-1 text-sm text-red-600">{errors.amount}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category *</label>
          <select
            value={data.category}
            onChange={(e) => setData('category', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {humanize(cat)}
              </option>
            ))}
          </select>
          {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
          <input
            type="text"
            value={data.description}
            onChange={(e) => setData('description', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
            maxLength={255}
          />
          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Expense Date *</label>
          <input
            type="date"
            required
            value={data.expense_date}
            onChange={(e) => setData('expense_date', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
          />
          {errors.expense_date && <p className="mt-1 text-sm text-red-600">{errors.expense_date}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Payment Method *</label>
          <select
            value={data.payment_method}
            onChange={(e) => setData('payment_method', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
          >
            {paymentMethods.map((method) => (
              <option key={method} value={method}>
                {method.charAt(0).toUpperCase() + method.slice(1)}
              </option>
            ))}
          </select>
          {errors.payment_method && <p className="mt-1 text-sm text-red-600">{errors.payment_method}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
          <textarea
            value={data.notes}
            onChange={(e) => setData('notes', e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
          />
          {errors.notes && <p className="mt-1 text-sm text-red-600">{errors.notes}</p>}
        </div>

        <div className="bg-coin-50 dark:bg-coin-900/20 border border-coin-200 dark:border-coin-800 rounded-lg p-4">
          <p className="text-sm text-coin-800 dark:text-coin-200">
            Changes to this requisition may require re-approval depending on your workflow.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={processing}
            className="flex-1 px-4 py-2 bg-coin-700 text-white rounded-lg hover:bg-coin-600 disabled:bg-gray-400 dark:disabled:bg-gray-700 transition font-medium"
          >
            {processing ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
