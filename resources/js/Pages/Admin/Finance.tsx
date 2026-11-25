import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';


type Summary = {
  total?: number;
  paid?: number;
  unpaid?: number;
  overdue_count?: number;
  overdue_amount?: number;
};

type ExpenseSummary = {
  total?: number;
  approved?: number;
  pending?: number;
};

type BudgetsSummary = {
  active_count?: number;
  total_budgeted?: number;
  exceeded_count?: number;
  critical_count?: number;
};

type PaymentsSummary = {
  total_clients?: number;
  clients_with_outstanding?: number;
  outstanding_value?: number;
};

type ApprovalsSummary = {
  pending?: number;
  approved_today?: number;
};

interface Props {
  auth?: any;
  invoicesSummary?: Summary;
  expensesSummary?: ExpenseSummary;
  netCashflow?: number;
  budgetsSummary?: BudgetsSummary;
  paymentsSummary?: PaymentsSummary;
  approvalsSummary?: ApprovalsSummary;
  months?: string[];
  revenueSeries?: number[];
  expenseSeries?: number[];
}

export default function FinancePage({
  auth = {} as any,
  invoicesSummary = {},
  expensesSummary = {},
  netCashflow = 0,
  budgetsSummary = {},
  paymentsSummary = {},
  approvalsSummary = {},
  months = [],
  revenueSeries = [],
  expenseSeries = [],
}: Props) {
  const netPositive = (netCashflow || 0) >= 0;

  const chartData = months.map((label, index) => ({
    label,
    revenue: revenueSeries[index] ?? 0,
    expenses: expenseSeries[index] ?? 0,
  }));

  return (
    <AuthenticatedLayout header="Finance" user={auth?.user as any}>
      <Head title="Finance" />
      <PageContainer>
        <PageHeader
          title="Finance Overview"
          description="A high-level view of revenue, expenses, budgets, and client payments."
          actions={
            <>
              <Link href={safeRoute('finance.dashboard')}>
                <Button>
                  <IconMapper name="wallet" size={16} className="mr-2" />
                  Finance module
                </Button>
              </Link>
              <Link href={safeRoute('admin.payments.index')}>
                <Button variant="outline">
                  <IconMapper name="dollar-sign" size={16} className="mr-2" />
                  Payments
                </Button>
              </Link>
            </>
          }
        />

          <StatGrid columns={4}>
            <StatCard
              icon={<IconMapper name="file-text" size={20} />}
              title="Total Invoiced"
              value={invoicesSummary.total || 0}
              subtitle={`Paid ${formatCurrencyMWK(invoicesSummary.paid || 0)}`}
              color="green"
              isCurrency
            />
            <StatCard
              icon={<IconMapper name="alert-circle" size={20} />}
              title="Overdue Invoices"
              value={invoicesSummary.overdue_count || 0}
              subtitle={`Overdue value ${formatCurrencyMWK(invoicesSummary.overdue_amount || 0)}`}
              color="red"
            />
            <StatCard
              icon={<IconMapper name="trending-down" size={20} />}
              title="Approved Expenses (YTD)"
              value={expensesSummary.approved || 0}
              subtitle={`Pending ${formatCurrencyMWK(expensesSummary.pending || 0)}`}
              color="amber"
              isCurrency
            />
            <StatCard
              icon={<IconMapper name={netPositive ? 'arrow-up-right' : 'arrow-down-right'} size={20} />}
              title="Net Cashflow"
              value={netCashflow || 0}
              subtitle="Paid invoices minus approved expenses"
              color={netPositive ? 'emerald' : 'rose'}
              isCurrency
            />
          </StatGrid>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-6 col-span-1 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Revenue vs Expenses</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Last 6 months</p>
                </div>
              </div>
              {chartData.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">No finance activity available yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-800">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 dark:text-gray-300">Month</th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600 dark:text-gray-300">Revenue</th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600 dark:text-gray-300">
                          Expenses
                        </th>
                        <th className="px-3 py-2 text-right font-semibold text-gray-600 dark:text-gray-300">Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {chartData.map((row) => {
                        const net = (row.revenue || 0) - (row.expenses || 0);
                        const positive = net >= 0;
                        return (
                          <tr key={row.label}>
                            <td className="px-3 py-2 text-gray-800 dark:text-gray-200">{row.label}</td>
                            <td className="px-3 py-2 text-right text-emerald-700 dark:text-emerald-300">
                              {formatCurrencyMWK(row.revenue || 0)}
                            </td>
                            <td className="px-3 py-2 text-right text-red-700 dark:text-red-300">
                              {formatCurrencyMWK(row.expenses || 0)}
                            </td>
                            <td
                              className={
                                'px-3 py-2 text-right font-semibold ' +
                                (positive ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300')
                              }
                            >
                              {formatCurrencyMWK(net)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <div className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Budgets</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Active budgets</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {budgetsSummary.active_count ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Total budgeted</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(budgetsSummary.total_budgeted || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs mt-2">
                    <span className="text-red-700">Exceeded</span>
                    <span className="font-semibold text-red-700">{budgetsSummary.exceeded_count ?? 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-yellow-700">At risk (80%+)</span>
                    <span className="font-semibold text-yellow-700">{budgetsSummary.critical_count ?? 0}</span>
                  </div>
                </div>
                <div className="mt-3">
                  <Link
                    href={safeRoute('finance.budgets.index')}
                    className="inline-flex items-center text-xs text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                  >
                    View budgets
                  </Link>
                </div>
              </Card>

              <Card className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Client Payments</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Total clients</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {paymentsSummary.total_clients ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Clients with outstanding</span>
                    <span className="font-semibold text-red-700 dark:text-red-300">
                      {paymentsSummary.clients_with_outstanding ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Outstanding value</span>
                    <span className="font-semibold text-red-700 dark:text-red-300">
                      {formatCurrencyMWK(paymentsSummary.outstanding_value || 0)}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <Link
                    href={safeRoute('admin.payments.index')}
                    className="inline-flex items-center text-xs text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                  >
                    Open payments checker
                  </Link>
                </div>
              </Card>

              <Card className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Approvals</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Pending approvals</span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {approvalsSummary.pending ?? 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Approved today</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {approvalsSummary.approved_today ?? 0}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <Link
                    href={safeRoute('admin.approvals.index')}
                    className="inline-flex items-center text-xs text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                  >
                    View approvals
                  </Link>
                </div>
              </Card>
            </div>
          </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
