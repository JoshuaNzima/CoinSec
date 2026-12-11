import React, { useEffect, useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import Pagination from '@/Components/Pagination';
import type { ClientOption } from '@/Components/Finance/Invoices/types';
import CreateInvoiceModal from '@/Components/Finance/Invoices/CreateInvoiceModal';
import EditInvoiceModal, { type InvoiceForEdit } from '@/Components/Finance/Invoices/EditInvoiceModal';
import InvoiceViewModal, { type InvoiceViewData } from '@/Components/Finance/Invoices/InvoiceViewModal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Table } from '@/Components/ui/table';
import type { PageProps } from '@/types';

// Date-only helper kept for parity with the rest of the finance pages.
const formatDate = (date: string) => formatDateMW('en-MW', date);

interface InvoiceLineItem {
  id: number;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

interface Invoice {
  id: number;
  invoice_number: string;
  client_name: string;
  client_email?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  invoice_date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  user: {
    id: number;
    name: string;
  };
  lineItems?: InvoiceLineItem[];
}

interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

interface PaginatedInvoices {
  data: Invoice[];
  links: PaginationLink[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

interface Props {
  invoices: PaginatedInvoices;
  summary: {
    total: number;
    paid: number;
    unpaid: number;
    overdue: number;
  };
  filters: {
    status?: string;
    start_date?: string;
    end_date?: string;
  };
  clients: ClientOption[];
  defaultBilling?: { year: number; month: number };
  invoiceDefaults?: { default_tax_percentage: number; payment_terms_days: number };
}

const STATUSES = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];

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

export default function InvoiceIndex({ invoices, summary, filters, clients, defaultBilling, invoiceDefaults }: Props) {
  const [filterStatus, setFilterStatus] = useState(filters.status || '');
  const [startDate, setStartDate] = useState(filters.start_date || '');
  const [endDate, setEndDate] = useState(filters.end_date || '');

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<InvoiceForEdit | null>(null);
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<InvoiceViewData | null>(null);
  const [viewError, setViewError] = useState<string | null>(null);
  const { url } = usePage<PageProps>();

  const rows = invoices?.data ?? [];

  const buildQuery = (overrides: Partial<{ status: string; start_date: string; end_date: string }> = {}) => {
    const status = overrides.status ?? filterStatus;
    const from = overrides.start_date ?? startDate;
    const to = overrides.end_date ?? endDate;
    const params: Record<string, string> = {};
    if (status) params.status = status;
    if (from) params.start_date = from;
    if (to) params.end_date = to;
    return params;
  };

  const handleExportCsv = () => {
    if (rows.length === 0) return;
    downloadCSV(
      'invoices-export.csv',
      rows.map((invoice) => ({
        invoice_number: invoice.invoice_number,
        client_name: invoice.client_name,
        total_amount: invoice.total_amount,
        status: invoice.status,
        invoice_date: invoice.invoice_date,
        due_date: invoice.due_date,
        user: invoice.user?.name,
      })),
    );
  };

  const handleFilter = () => {
    router.get(safeRoute('finance.invoices.index'), buildQuery());
  };

  const handleClearFilters = () => {
    setFilterStatus('');
    setStartDate('');
    setEndDate('');
    router.get(safeRoute('finance.invoices.index'));
  };

  const setStatusAndFetch = (status: string) => {
    setFilterStatus(status);
    router.get(safeRoute('finance.invoices.index'), buildQuery({ status }));
  };

  const goToPage = (page: number) => {
    router.get(safeRoute('finance.invoices.index'), { ...buildQuery(), page });
  };

  const openEdit = async (id: number) => {
    setLoadingId(id);
    try {
      const response = await fetch(safeRoute('finance.invoices.show', id), {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (response.ok) {
        const json = (await response.json()) as InvoiceForEdit;
        setEditing(json);
        setEditOpen(true);
      } else {
        router.visit(safeRoute('finance.invoices.edit', id));
      }
    } catch {
      router.visit(safeRoute('finance.invoices.edit', id));
    } finally {
      setLoadingId(null);
    }
  };

  const openView = async (id: number) => {
    setLoadingId(id);
    setViewError(null);
    try {
      const response = await fetch(safeRoute('finance.invoices.show', id), {
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!response.ok) {
        throw new Error(`Unable to load invoice details (${response.status}).`);
      }
      setViewing((await response.json()) as InvoiceViewData);
    } catch (error) {
      setViewError(error instanceof Error ? error.message : 'Unable to load invoice details.');
    } finally {
      setLoadingId(null);
    }
  };

  useEffect(() => {
    const query = typeof url === 'string' ? (url.split('?')[1] ?? '') : '';
    if (!query) return;
    const params = new URLSearchParams(query);
    if (params.get('create') === '1' && !createOpen) {
      setCreateOpen(true);
    }
    const editId = params.get('edit');
    const viewId = params.get('view');
    if (editId && !editing && !editOpen) {
      openEdit(Number(editId));
    }
    if (viewId && !viewing && loadingId === null) {
      openView(Number(viewId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const closeCreate = () => {
    setCreateOpen(false);
    const query = typeof url === 'string' ? (url.split('?')[1] ?? '') : '';
    const params = new URLSearchParams(query);
    if (params.has('create')) {
      params.delete('create');
      router.get(safeRoute('finance.invoices.index'), Object.fromEntries(params.entries()), {
        preserveState: true,
        preserveScroll: true,
        replace: true,
      });
    }
  };

  const closeView = () => {
    setViewing(null);
    setViewError(null);
    const query = typeof url === 'string' ? (url.split('?')[1] ?? '') : '';
    const params = new URLSearchParams(query);
    if (params.has('view')) {
      params.delete('view');
      router.get(safeRoute('finance.invoices.index'), Object.fromEntries(params.entries()), {
        preserveState: true,
        preserveScroll: true,
        replace: true,
      });
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      sent: 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200',
      paid: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
      overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
      cancelled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <AuthenticatedLayout header="Invoices">
      <Head title="Invoices" />
      <PageContainer>
        <PageHeader
          title="Invoices"
          description="Manage client invoices, payment status, and balances."
          actions={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              + New invoice
            </button>
          }
        />

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['', ...STATUSES].map((status) => {
            const active = (status === '' && !filterStatus) || status === filterStatus;
            const label = status === '' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1);
            return (
              <button
                key={status || 'all'}
                onClick={() => setStatusAndFetch(status)}
                className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap ${active ? 'bg-coin-700 text-white' : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700'}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Total Invoiced</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{formatCurrencyMWK(summary.total)}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Paid</p>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrencyMWK(summary.paid)}</p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Unpaid</p>
            <p className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
              {formatCurrencyMWK(summary.unpaid)}
            </p>
          </div>
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Overdue</p>
            <p className="text-3xl font-bold text-red-600 dark:text-red-400">{summary.overdue} invoices</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                <option value="">All Status</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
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

        {/* Invoices Table */}
        <div className="md:hidden space-y-3">
          {rows.length > 0 ? (
            rows.map((invoice) => (
              <div
                key={invoice.id}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {invoice.invoice_number}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-300 truncate">{invoice.client_name}</div>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(invoice.status)}`}>
                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Amount</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(invoice.total_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Due</span>
                    <span className="text-gray-700 dark:text-gray-200">{formatDate(invoice.due_date)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500 dark:text-gray-400">Created By</span>
                    <span className="text-gray-700 dark:text-gray-200 truncate">{invoice.user?.name}</span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openView(invoice.id)}
                    disabled={loadingId === invoice.id}
                    className="px-3 py-1.5 rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    View
                  </button>
                  {invoice.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => openEdit(invoice.id)}
                      className="px-3 py-1.5 rounded-md bg-coin-700 text-white hover:bg-coin-600 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={loadingId === invoice.id}
                    >
                      {loadingId === invoice.id ? 'Opening…' : 'Edit'}
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow p-6 text-center text-gray-500 dark:text-gray-400">
              No invoices found.
            </div>
          )}
        </div>

        <div className="hidden md:block bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow overflow-x-auto">
          <Table className="min-w-[900px]">
            <thead className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Invoice #
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Client</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Amount</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Due Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Status</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Created By
                </th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 dark:text-gray-100">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {rows.length > 0 ? (
                rows.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60 transition">
                    <td className="px-6 py-4 text-sm font-medium text-coin-700 dark:text-coin-200">
                      {invoice.invoice_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{invoice.client_name}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(invoice.total_amount)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(invoice.status)}`}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-300">{invoice.user?.name}</td>
                    <td className="px-6 py-4 text-sm space-x-2">
                      <button
                        type="button"
                        onClick={() => openView(invoice.id)}
                        disabled={loadingId === invoice.id}
                        className="text-coin-700 hover:text-coin-800 disabled:opacity-50 dark:text-coin-200 dark:hover:text-coin-100 font-medium"
                      >
                        View
                      </button>
                      {invoice.status === 'draft' && (
                        <button
                          type="button"
                          onClick={() => openEdit(invoice.id)}
                          className="text-coin-700 hover:text-coin-800 dark:text-coin-200 dark:hover:text-coin-100 font-medium disabled:opacity-50"
                          disabled={loadingId === invoice.id}
                        >
                          {loadingId === invoice.id ? 'Opening…' : 'Edit'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                    No invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>

        {/* Pagination */}
        {invoices && invoices.last_page > 1 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow">
            <Pagination currentPage={invoices.current_page} totalPages={invoices.last_page} onPageChange={goToPage} />
          </div>
        )}
        {viewError && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          >
            {viewError}
          </div>
        )}

        <CreateInvoiceModal
          open={createOpen}
          onClose={closeCreate}
          clients={clients}
          defaultBilling={defaultBilling}
          invoiceDefaults={invoiceDefaults}
        />

        {editing && (
          <EditInvoiceModal
            open={editOpen}
            onClose={() => {
              setEditOpen(false);
              setEditing(null);
            }}
            invoice={editing}
            invoiceDefaults={invoiceDefaults}
          />
        )}
        {viewing && <InvoiceViewModal invoice={viewing} open={Boolean(viewing)} onClose={closeView} />}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
