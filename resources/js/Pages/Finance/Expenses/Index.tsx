import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import Pagination from '@/Components/Pagination';
import CreateExpenseModal from '@/Components/Finance/Expenses/CreateExpenseModal';
import EditExpenseModal from '@/Components/Finance/Expenses/EditExpenseModal';
import ViewExpenseModal from '@/Components/Finance/Expenses/ViewExpenseModal';
import type { Expense, ExpenseRouteNames } from '@/Components/Finance/Expenses/types';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_STATUSES,
  humanize,
  humanizeStatus,
} from '@/Components/Finance/Expenses/types';
import type { PageProps as AppPageProps } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Table } from '@/Components/ui/table';
import type { BudgetOption } from '@/Components/Finance/BudgetSelect';

const formatDate = (date: string) => formatDateMW('en-MW', date);

interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

interface PaginatedExpenses {
  data: Expense[];
  links: PaginationLink[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface Props {
  expenses: PaginatedExpenses;
  budgets: BudgetOption[];
  requisitions: { id: number; title: string; budget_id: number; amount: number }[];
  totals: {
    total: number;
    approved: number;
    pending: number;
    petty_cash: number;
    requisitions_total: number;
    requisitions_count: number;
    by_category: Array<{ category: string; total: number }>;
  };
  filters: {
    category?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
    payment_method?: string;
  };
}

function downloadCSV(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows || rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(',')]
    .concat(rows.map((row) => keys.map((key) => `"${String(row[key] ?? '')}"`).join(',')))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

const STATUS_BADGES: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
};

function statusBadgeClass(status: string): string {
  return STATUS_BADGES[status] || 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
}

export default function ExpenseIndex({ expenses, totals, filters, budgets, requisitions }: Props) {
  const [filterCategory, setFilterCategory] = useState(filters.category || '');
  const [filterStatus, setFilterStatus] = useState(filters.status || '');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState(filters.payment_method || '');
  const [startDate, setStartDate] = useState(filters.start_date || '');
  const [endDate, setEndDate] = useState(filters.end_date || '');

  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const { url, props } = usePage<AppPageProps>();
  const currentUserId = props.auth?.user?.id;
  const isAdminRoute = typeof url === 'string' && url.startsWith('/admin/');
  const listRouteName = isAdminRoute ? 'admin.requisitions.index' : 'finance.expenses.index';
  const showRouteName = isAdminRoute ? 'admin.requisitions.show' : 'finance.expenses.show';
  const updateRouteName = isAdminRoute ? 'admin.requisitions.update' : 'finance.expenses.update';
  const storeRouteName = isAdminRoute ? 'admin.requisitions.store' : 'finance.expenses.store';
  const routeNames: ExpenseRouteNames = {
    approve: 'finance.expenses.approve',
    reject: 'finance.expenses.reject',
    resubmit: 'finance.expenses.resubmit',
  };

  const rows = expenses?.data ?? [];

  const openViewModal = async (id: number) => {
    setLoadingId(id);
    try {
      const response = await fetch(safeRoute(showRouteName, id), {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to load requisition');
      }

      const json = (await response.json()) as Expense;
      setViewingExpense(json);
    } catch {
      router.visit(safeRoute(showRouteName, id));
    } finally {
      setLoadingId(null);
    }
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    downloadCSV(
      'requisitions-export.csv',
      rows.map((expense) => ({
        date: expense.expense_date,
        description: expense.description,
        category: expense.category,
        budget: expense.budget?.name,
        requisition: expense.requisition?.title,
        amount: expense.amount,
        payment_method: expense.payment_method,
        status: expense.status,
        user: expense.user?.name,
      })),
    );
  };

  const handleFilter = () => {
    const params: Record<string, string> = {};
    if (filterCategory) params.category = filterCategory;
    if (filterStatus) params.status = filterStatus;
    if (filterPaymentMethod) params.payment_method = filterPaymentMethod;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;

    router.get(safeRoute(listRouteName), params);
  };

  const handleClearFilters = () => {
    setFilterCategory('');
    setFilterStatus('');
    setFilterPaymentMethod('');
    setStartDate('');
    setEndDate('');
    router.get(safeRoute(listRouteName));
  };

  const goToPage = (page: number) => {
    router.get(safeRoute(listRouteName), {
      category: filterCategory || undefined,
      status: filterStatus || undefined,
      payment_method: filterPaymentMethod || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      page,
    });
  };

  return (
    <AuthenticatedLayout header="Requisitions">
      <Head title="Requisitions" />
      <PageContainer>
        <PageHeader
          title="Requisitions"
          description="Review, create, and track submitted expenses and requisitions."
          actions={
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              New requisition
            </button>
          }
        />

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Expenses</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formatCurrencyMWK(totals.total)}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Petty Cash</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {formatCurrencyMWK(totals.petty_cash)}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Requisitions</p>
            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
              {formatCurrencyMWK(totals.requisitions_total)}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{totals.requisitions_count} items</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Pending Approval</p>
            <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {formatCurrencyMWK(totals.pending)}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                <option value="">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {humanize(cat)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                <option value="">All Status</option>
                {EXPENSE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {humanizeStatus(status)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payment Method</label>
              <select
                value={filterPaymentMethod}
                onChange={(e) => setFilterPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                <option value="">All Methods</option>
                {EXPENSE_PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {humanizeStatus(method)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={handleFilter}
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-coin-700 text-white rounded-lg hover:bg-coin-600 transition text-sm"
            >
              Apply Filters
            </button>
            <button
              onClick={handleClearFilters}
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition text-sm dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              Clear Filters
            </button>
            <button
              onClick={handleExportCsv}
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm"
            >
              Export CSV
            </button>
          </div>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-3">
          {rows.length > 0 ? (
            rows.map((expense) => (
              <div
                key={expense.id}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {expense.description || `Requisition #${expense.id}`}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300">{formatDate(expense.expense_date)}</div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${statusBadgeClass(expense.status)}`}>
                    {humanizeStatus(expense.status)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Amount</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(expense.amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Category</span>
                    <span className="px-2 py-0.5 rounded bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200 text-xs font-medium">
                      {humanize(expense.category)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Budget</span>
                    <span className="text-gray-700 dark:text-gray-200 truncate">
                      {expense.budget?.name || 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Method</span>
                    <span className="text-gray-700 dark:text-gray-200">{expense.payment_method}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">User</span>
                    <span className="text-gray-700 dark:text-gray-200 truncate">{expense.user?.name || '-'}</span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openViewModal(expense.id)}
                    className="px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={loadingId === expense.id}
                  >
                    {loadingId === expense.id ? 'Opening…' : 'View'}
                  </button>
                  {expense.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpense(expense);
                        setEditModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-md bg-coin-700 text-white hover:bg-coin-600"
                    >
                      Edit
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6 text-center text-gray-500 dark:text-gray-400">
              No requisitions found.
            </div>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow overflow-x-auto">
          <Table className="min-w-[950px]">
            <thead className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Category</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Budget</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Method</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">User</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {rows.length > 0 ? (
                rows.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition">
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {formatDate(expense.expense_date)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{expense.description || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-2 py-1 bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200 rounded text-xs font-medium">
                        {humanize(expense.category)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {expense.budget?.name || 'Unassigned'}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(expense.amount)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{expense.payment_method}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${statusBadgeClass(expense.status)}`}>
                        {humanizeStatus(expense.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{expense.user?.name}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openViewModal(expense.id)}
                          className="text-coin-700 hover:text-coin-800 dark:text-coin-200 dark:hover:text-coin-100 font-medium disabled:opacity-50"
                          disabled={loadingId === expense.id}
                        >
                          {loadingId === expense.id ? 'Opening…' : 'View'}
                        </button>
                        {expense.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpense(expense);
                              setEditModalOpen(true);
                            }}
                            className="text-coin-700 hover:text-coin-800 dark:text-coin-200 dark:hover:text-coin-100 font-medium"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    No requisitions found.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>

        {/* Pagination */}
        {expenses && expenses.last_page > 1 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow">
            <Pagination currentPage={expenses.current_page} totalPages={expenses.last_page} onPageChange={goToPage} />
          </div>
        )}

        <CreateExpenseModal
          open={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          categories={EXPENSE_CATEGORIES}
          paymentMethods={EXPENSE_PAYMENT_METHODS}
          storeRouteName={storeRouteName}
          budgets={budgets}
          requisitions={requisitions}
        />

        {editingExpense && (
          <EditExpenseModal
            key={editingExpense.id}
            open={editModalOpen}
            onClose={() => {
              setEditModalOpen(false);
              setEditingExpense(null);
            }}
            expense={editingExpense}
            categories={EXPENSE_CATEGORIES}
            paymentMethods={EXPENSE_PAYMENT_METHODS}
            updateRouteName={updateRouteName}
            budgets={budgets}
            requisitions={requisitions}
          />
        )}

        {viewingExpense && (
          <ViewExpenseModal
            open={viewingExpense !== null}
            onClose={() => setViewingExpense(null)}
            expense={viewingExpense}
            currentUserId={currentUserId}
            routeNames={routeNames}
          />
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
