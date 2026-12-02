import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import { Card } from '@/Components/ui/card';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Table } from '@/Components/ui/table';

interface MonthlyReport {
  month: string;
  revenue: number;
  expenses: number;
  net: number;
  invoices_count: number;
  expenses_count: number;
}

interface BudgetUtilization {
  budget_name: string;
  category: string;
  budgeted: number;
  spent: number;
  committed: number;
  remaining: number;
  percentage: number;
}

interface AgingReport {
  bucket: string;
  amount: number;
  invoices_count: number;
}

interface Props {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
      roles: string[];
      permissions: string[];
    };
  };
  dateFrom: string;
  dateTo: string;
  summary: {
    total_revenue: number;
    total_expenses: number;
    net: number;
    revenue_count: number;
    expense_count: number;
  };
  monthlyData: MonthlyReport[];
  budgetUtilization: BudgetUtilization[];
  agingReport: AgingReport[];
  years: number[];
}

function downloadCSV(filename: string, rows: any[]) {
  if (!rows || rows.length === 0) return;
  const keys = Object.keys(rows[0]);
  const csv = [keys.join(',')].concat(rows.map((r) => keys.map((k) => `"${String(r[k] ?? '')}"`).join(','))).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FinanceReports(props: Props) {
  const {
    auth,
    dateFrom,
    dateTo,
    summary,
    monthlyData = [],
    budgetUtilization = [],
    agingReport = [],
    years = [],
  } = props;

  const currentYear = new Date().getFullYear();
  const [filterYear, setFilterYear] = useState(currentYear);
  const [filterMonth, setFilterMonth] = useState<number | ''>('');
  const [dateRangeFrom, setDateRangeFrom] = useState(dateFrom || `${currentYear}-01-01`);
  const [dateRangeTo, setDateRangeTo] = useState(dateTo || `${currentYear}-12-31`);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState('');

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const handleApplyFilters = () => {
    router.get(safeRoute('finance.reports'), {
      year: filterYear,
      month: filterMonth || undefined,
      date_from: dateRangeFrom,
      date_to: dateRangeTo,
    });
  };

  const handleExportCsv = () => {
    if (!monthlyData || monthlyData.length === 0) {
      // Fallback: export from summary if no monthly data
      downloadCSV('finance-summary.csv', [summary]);
      return;
    }
    const rows = monthlyData.map((r) => ({
      month: r.month,
      revenue: r.revenue,
      expenses: r.expenses,
      net: r.net,
      invoices: r.invoices_count,
      expenses_count: r.expenses_count,
    }));
    downloadCSV('finance-monthly-report.csv', rows);
  };

  const handleExportPdf = () => {
    window.open(safeRoute('finance.reports.export', {
      date_from: dateRangeFrom,
      date_to: dateRangeTo,
      format: 'pdf',
    }), '_blank', 'noopener,noreferrer');
  };

  const handleEmailReport = () => {
    setEmailSending(true);
    setEmailError('');
    setEmailSent(false);
    router.post(
      safeRoute('finance.reports.email'),
      { date_from: dateRangeFrom, date_to: dateRangeTo },
      {
        onSuccess: () => {
          setEmailSent(true);
          setEmailSending(false);
        },
        onError: (errs: any) => {
          setEmailError((Object.values(errs)[0] as string) || 'Failed to send email');
          setEmailSending(false);
        },
        onFinish: () => setEmailSending(false),
      },
    );
  };

  const canExport = monthlyData.length > 0;

  return (
    <AuthenticatedLayout header="Finance Reports" user={auth?.user}>
      <Head title="Finance Reports" />
      <PageContainer>
        <PageHeader
          title="Finance reports"
          description="Generate and export financial reports for a selected period."
        />

        {/* Filter Section */}
        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Date Range & Filters</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Year</label>
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Month (optional)
              </label>
              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              >
                <option value="">All Months</option>
                {months.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
              <input
                type="date"
                value={dateRangeFrom}
                onChange={(e) => setDateRangeFrom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
              <input
                type="date"
                value={dateRangeTo}
                onChange={(e) => setDateRangeTo(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              onClick={handleApplyFilters}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm text-white transition hover:bg-coin-600 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              <IconMapper name="Filter" size={16} className="mr-2" />
              Apply Filters
            </button>
            <button
              onClick={handleExportCsv}
              disabled={!canExport}
              className="inline-flex w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 sm:w-auto"
            >
              <IconMapper name="Download" size={16} className="mr-2" />
              Export CSV
            </button>
            <button
              onClick={handleExportPdf}
              disabled={!canExport}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm text-white transition hover:bg-coin-600 disabled:opacity-50 dark:bg-coin-600 dark:hover:bg-coin-500"
            >
              <IconMapper name="FileText" size={16} className="mr-2" />
              Export PDF
            </button>
            <button
              onClick={handleEmailReport}
              disabled={emailSending || !canExport}
              className="inline-flex w-full items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800 sm:w-auto"
            >
              <IconMapper name="Mail" size={16} className="mr-2" />
              {emailSending ? 'Sending...' : 'Email Report'}
            </button>
          </div>
          {emailSent && (
            <p className="mt-2 text-sm text-emerald-600 dark:text-emerald-400">
              Report sent successfully to your email.
            </p>
          )}
          {emailError && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{emailError}</p>}
        </Card>

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="TrendingUp" size={20} />}
            title="Total revenue"
            value={summary.total_revenue}
            subtitle={`${summary.revenue_count} paid invoices`}
            color="green"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="TrendingDown" size={20} />}
            title="Total expenses"
            value={summary.total_expenses}
            subtitle={`${summary.expense_count} approved expenses`}
            color="red"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Net result"
            value={summary.net}
            subtitle="Revenue less expenses"
            color={summary.net >= 0 ? 'green' : 'red'}
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="CalendarDays" size={20} />}
            title="Period"
            value={`${dateRangeFrom} – ${dateRangeTo}`}
            subtitle="Selected report range"
            color="blue"
          />
        </StatGrid>

        {/* Monthly Breakdown Table */}
        {monthlyData.length > 0 && (
          <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Monthly Revenue vs Expenses</h2>
            <div className="overflow-x-auto">
              <Table className="text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">Month</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Revenue</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Expenses</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Net</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Invoices</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Expenses #</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {monthlyData.map((row) => (
                    <tr key={row.month} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{row.month}</td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                        {formatCurrencyMWK(row.revenue)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600 dark:text-red-400">
                        {formatCurrencyMWK(row.expenses)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${row.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}
                      >
                        {formatCurrencyMWK(row.net)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">{row.invoices_count}</td>
                      <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">{row.expenses_count}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        )}

        {/* Budget Utilization */}
        {budgetUtilization.length > 0 && (
          <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Budget Utilization</h2>
            <div className="overflow-x-auto">
              <Table className="text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">Budget</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">Category</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Budgeted</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Spent</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Committed</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Remaining</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">% Used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {budgetUtilization.map((b) => (
                    <tr key={b.budget_name} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{b.budget_name}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{b.category}</td>
                      <td className="px-4 py-3 text-right text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(b.budgeted)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600 dark:text-red-400">
                        {formatCurrencyMWK(b.spent)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-700 dark:text-amber-300">
                        {formatCurrencyMWK(b.committed)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">
                        {formatCurrencyMWK(b.remaining)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`px-2 py-1 rounded text-xs font-medium ${
                            b.percentage >= 100
                              ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                              : b.percentage >= 80
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                          }`}
                        >
                          {b.percentage.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        )}

        {/* A/R Aging Report */}
        {agingReport.length > 0 && (
          <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Invoice Aging</h2>
            <div className="overflow-x-auto">
              <Table className="text-sm">
                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-200">Bucket</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Amount</th>
                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-200">Invoices</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {agingReport.map((r) => (
                    <tr key={r.bucket} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">{r.bucket}</td>
                      <td className="px-4 py-3 text-right text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(r.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">{r.invoices_count}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        )}

        {/* Empty State */}
        {monthlyData.length === 0 && budgetUtilization.length === 0 && agingReport.length === 0 && (
          <Card className="p-12 text-center dark:bg-gray-800 dark:border-gray-700">
            <IconMapper name="FileText" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">No Report Data</h3>
            <p className="text-gray-500 dark:text-gray-400">
              Select a date range and apply filters to generate a report.
            </p>
          </Card>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
