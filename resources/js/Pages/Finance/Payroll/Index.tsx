import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link, router } from '@inertiajs/react';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import { Table } from '@/Components/ui/table';
import PayrollGroupTabs from '@/Components/Finance/Payroll/PayrollGroupTabs';

interface Run {
  id: number;
  payee_type?: 'guard' | 'user' | null;
  period_start: string;
  period_end: string;
  status: string;
  approval_status?: string | null;
  payment_status?: string;
  payroll_group_label?: string;
  gross_total: string;
  deductions_total: string;
  net_total: string;
  entries_count: number;
}

interface Props {
  canManagePayProfiles: boolean;
  payrollGroups: Record<string, string>;
  filters: {
    search: string;
    status: string;
    group: string;
    mode: 'guards' | 'staff';
  };
  runs: {
    data: Run[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
    from: number | null;
    to: number | null;
  };
}

const statusClass: Record<string, string> = {
  draft: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  processed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
};

const formatStatus = (status: string) => status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const approvalStatus = (run: Run) => run.approval_status ?? run.status;

export default function PayrollIndex({ runs, canManagePayProfiles, payrollGroups, filters }: Props) {
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState(filters.status);
  const [group, setGroup] = useState(filters.group);
  const hasFilters = Boolean(filters.search || filters.status || filters.group);

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const query = {
      search: search.trim(),
      status,
      group,
      mode: filters.mode,
    };
    router.get(
      safeRoute('finance.payroll.index'),
      Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '')),
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout header="Payroll Runs">
      <Head title="Payroll Runs" />
      <PageContainer>
        <PageHeader
          title="Payroll Runs"
          description="Review payroll periods, processing status, and totals."
          actions={
            <div className="flex flex-wrap gap-2">
              {canManagePayProfiles && (
                <Link
                  href={`${safeRoute('finance.payroll.profiles')}?mode=${filters.mode}`}
                  className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  View employee salaries
                </Link>
              )}
              <Link
                href={`${safeRoute('finance.payroll.create')}?mode=${filters.mode}`}
                className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
              >
                Create payroll run
              </Link>
            </div>
          }
        />
        <PayrollGroupTabs mode={filters.mode} />
        <form
          onSubmit={applyFilters}
          className="mb-5 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,1fr)_12rem_16rem_auto_auto] dark:border-gray-800 dark:bg-gray-900"
        >
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Search payroll runs
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Run ID, period, or group"
              className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            />
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            >
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="processed">Processed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Payable group
            <select
              value={group}
              onChange={(event) => setGroup(event.target.value)}
              className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            >
              <option value="">All groups</option>
              <option value="all">Legacy combined run</option>
              {Object.entries(payrollGroups).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            className="self-end rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
          >
            Apply
          </button>
          <Link
            href={`${safeRoute('finance.payroll.index')}?mode=${filters.mode}`}
            className="self-end rounded-md border border-gray-300 px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Clear
          </Link>
        </form>
        {runs.data.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No matching payroll runs' : 'No payroll runs yet'}
            description={
              hasFilters
                ? 'Try changing or clearing the search and filters.'
                : 'Create a run for a pay period to calculate payroll entries.'
            }
            variant="card"
            action={
              hasFilters ? (
                <Link
                  href={`${safeRoute('finance.payroll.index')}?mode=${filters.mode}`}
                  className="inline-flex items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  href={`${safeRoute('finance.payroll.create')}?mode=${filters.mode}`}
                  className="inline-flex items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
                >
                  Create payroll run
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="space-y-3 lg:hidden">
              {runs.data.map((run) => (
                <Card key={run.id}>
                  <CardContent className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatDateMW('en-MW', run.period_start)} – {formatDateMW('en-MW', run.period_end)}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">
                          {run.payroll_group_label ?? 'Legacy combined run'}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {run.payee_type === 'user'
                            ? 'Staff'
                            : run.payee_type === 'guard'
                              ? 'Guards'
                              : 'Legacy combined'}
                        </div>
                        <div className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                          {run.entries_count} {run.entries_count === 1 ? 'payee' : 'payees'}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[approvalStatus(run)] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}
                      >
                        {formatStatus(approvalStatus(run))}
                      </span>
                      {run.payment_status && run.approval_status === 'approved' && (
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Payment: {formatStatus(run.payment_status)}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 border-t border-gray-200 pt-3 text-sm dark:border-gray-800">
                      <div>
                        <div className="text-gray-500 dark:text-gray-400">Gross</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          {formatCurrencyMWK(Number(run.gross_total))}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-500 dark:text-gray-400">Net</div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          {formatCurrencyMWK(Number(run.net_total))}
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`${safeRoute('finance.payroll.show', run.id)}?mode=${run.payee_type === 'user' ? 'staff' : 'guards'}`}
                      className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-coin-700 hover:bg-gray-50 dark:border-gray-700 dark:text-coin-300 dark:hover:bg-gray-800"
                    >
                      View run
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900 lg:block">
              <Table className="min-w-[780px]">
                <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Pay period
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Group
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Status
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Payees
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Gross
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Net
                    </th>
                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {runs.data.map((run) => (
                    <tr key={run.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/60">
                      <td className="px-5 py-4 text-sm text-gray-900 dark:text-gray-100">
                        {formatDateMW('en-MW', run.period_start)} – {formatDateMW('en-MW', run.period_end)}
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-700 dark:text-gray-300">
                        <div>{run.payroll_group_label ?? 'Legacy combined run'}</div>
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          {run.payee_type === 'user'
                            ? 'Staff'
                            : run.payee_type === 'guard'
                              ? 'Guards'
                              : 'Legacy combined'}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass[approvalStatus(run)] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}
                        >
                          {formatStatus(approvalStatus(run))}
                        </span>
                        {run.payment_status && run.approval_status === 'approved' && (
                          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Payment: {formatStatus(run.payment_status)}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right text-sm text-gray-700 dark:text-gray-300">
                        {run.entries_count}
                      </td>
                      <td className="px-5 py-4 text-right text-sm text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(Number(run.gross_total))}
                      </td>
                      <td className="px-5 py-4 text-right text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(Number(run.net_total))}
                      </td>
                      <td className="px-5 py-4 text-right text-sm">
                        <Link
                          href={`${safeRoute('finance.payroll.show', run.id)}?mode=${run.payee_type === 'user' ? 'staff' : 'guards'}`}
                          className="font-medium text-coin-700 hover:text-coin-900 dark:text-coin-300 dark:hover:text-coin-200"
                        >
                          View run
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <Pagination
              currentPage={runs.current_page}
              lastPage={runs.last_page}
              total={runs.total}
              perPage={runs.per_page}
              from={runs.from ?? 0}
              to={runs.to ?? 0}
              baseUrl={safeRoute('finance.payroll.index')}
              filters={{ search: filters.search, status: filters.status, group: filters.group, mode: filters.mode }}
            />
          </>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
