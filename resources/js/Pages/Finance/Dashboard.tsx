import React, { useState, useEffect } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { Card } from '@/Components/ui/card';
import ActionTile from '@/Components/ui/ActionTile';
import FinanceDrilldownPanel from '@/Components/FinanceDrilldownPanel';
import RequisitionSummary from '@/Components/Requisitions/RequisitionSummary';
import IncentiveSummary from '@/Components/IncentiveSummary';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';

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
  invoicesSummary: {
    total: number;
    paid: number;
    unpaid: number;
    overdue_count: number;
    overdue_amount: number;
  };
  expensesSummary: {
    total: number;
    approved: number;
    pending: number;
    approved_count: number;
    pending_count: number;
  };
  netCashflow: number;
  recent: Array<{
    type: string;
    id: number;
    amount: number;
    category?: string;
    status?: string;
    date: string;
    user: string | null;
  }>;
  myRequisitions: {
    this_month_total: number;
    pending_count: number;
    approved_count: number;
    rejected_count: number;
  } | null;
  lastPayroll: {
    id: number;
    period_start: string;
    period_end: string;
    status: string;
    gross_total: number;
    net_total: number;
  } | null;
  incentiveSummary: any;
}

export default function FinanceDashboard(props: Props) {
  const {
    auth,
    invoicesSummary = { total: 0, paid: 0, unpaid: 0, overdue_count: 0, overdue_amount: 0 },
    expensesSummary = { total: 0, approved: 0, pending: 0, approved_count: 0, pending_count: 0 },
    netCashflow = 0,
    recent = [],
    myRequisitions = null,
    lastPayroll = null,
    incentiveSummary = null,
  } = props;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState<any | null>(null);

  const paidTotal = Number(invoicesSummary.paid || 0);
  const approvedExpensesTotal = Number(expensesSummary.approved || 0);
  const overdueCount = Number(invoicesSummary.overdue_count || 0);
  const overdueAmount = Number(invoicesSummary.overdue_amount || 0);

  const rawRoles = (auth?.user?.roles ?? []) as (string | { id: number; name: string })[];
  const roles = rawRoles.map((r: any) => (typeof r === 'string' ? r : r.name));
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const financialRoles = roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting'].includes(r));

  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <AuthenticatedLayout header="Finance Dashboard" user={auth?.user}>
      <Head title="Finance Dashboard" />
      <PageContainer>
        <PageHeader
          title="Finance dashboard"
          description={`Financial overview and analytics · Updated ${formatTime(currentTime)}`}
        />
        <StatGrid columns={6}>
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Net cashflow"
            value={netCashflow}
            subtitle="Paid revenue less approved expenses"
            color={netCashflow >= 0 ? 'green' : 'red'}
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="TrendingUp" size={20} />}
            title="Paid revenue"
            value={paidTotal}
            subtitle="Payments received"
            color="green"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="CircleDollarSign" size={20} />}
            title="Approved expenses"
            value={approvedExpensesTotal}
            subtitle="Approved requisitions"
            color="amber"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="Clock3" size={20} />}
            title="Pending expenses"
            value={expensesSummary.pending || 0}
            subtitle={`${Number(expensesSummary.pending_count || 0)} awaiting approval`}
            color="blue"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="TriangleAlert" size={20} />}
            title="Overdue"
            value={overdueCount}
            subtitle={formatCurrencyMWK(overdueAmount)}
            color="red"
          />
          <StatCard
            icon={<IconMapper name="FileText" size={20} />}
            title="Unpaid invoices"
            value={invoicesSummary.unpaid}
            subtitle="Outstanding balance"
            color="slate"
            isCurrency
          />
        </StatGrid>

        {/* Quick Navigation Links to other finance pages */}
        {financialRoles && (
          <div className="flex flex-wrap gap-2">
            <Link
              href={safeRoute('finance.analytics')}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-coin-700 hover:bg-coin-50 dark:border-gray-700 dark:bg-gray-900 dark:text-coin-300 dark:hover:bg-gray-800"
            >
              <IconMapper name="BarChart3" size={16} />
              Analytics
            </Link>
            <Link
              href={safeRoute('finance.reports')}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-coin-700 hover:bg-coin-50 dark:border-gray-700 dark:bg-gray-900 dark:text-coin-300 dark:hover:bg-gray-800"
            >
              <IconMapper name="FileText" size={16} />
              Reports
            </Link>
            <Link
              href={safeRoute('finance.petty-cash.index')}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-coin-700 hover:bg-coin-50 dark:border-gray-700 dark:bg-gray-900 dark:text-coin-300 dark:hover:bg-gray-800"
            >
              <IconMapper name="Wallet" size={16} />
              Petty Cash
            </Link>
          </div>
        )}

        <RequisitionSummary />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="FileText" size={20} />}
            title="Total invoiced"
            value={invoicesSummary.total || 0}
            subtitle="All-time invoices"
            color="blue"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="CircleCheck" size={20} />}
            title="Paid"
            value={invoicesSummary.paid || 0}
            subtitle="Revenue collected"
            color="green"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="Clock3" size={20} />}
            title="Unpaid"
            value={invoicesSummary.unpaid || 0}
            subtitle="Pending payments"
            color="amber"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="TriangleAlert" size={20} />}
            title="Overdue"
            value={overdueCount}
            subtitle={formatCurrencyMWK(overdueAmount)}
            color="red"
          />
        </StatGrid>

        {/* Action Tiles */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          <ActionTile
            icon={<IconMapper name="FilePlus" size={24} />}
            title="New Invoice"
            description="Create and send invoice"
            href={`${safeRoute('finance.invoices.index')}?create=1`}
            color="bg-coin-700 dark:bg-coin-600"
          />
          <ActionTile
            icon={<IconMapper name="TrendingDown" size={24} />}
            title="New Requisition"
            description="Submit expense request"
            href={safeRoute('requisitions.index')}
            color="bg-coin-700 dark:bg-coin-600"
          />
          <ActionTile
            icon={<IconMapper name="PieChart" size={24} />}
            title="Budgets"
            description="View and manage budgets"
            href={safeRoute('finance.budgets.index')}
            color="bg-coin-700 dark:bg-coin-600"
          />
          <ActionTile
            icon={<IconMapper name="Users" size={24} />}
            title="Payroll"
            description="Process payroll"
            href={safeRoute('finance.payroll.index')}
            color="bg-coin-700 dark:bg-coin-600"
          />
        </div>

        {/* My Requisitions + Last Payroll + Incentives */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          {myRequisitions && (
            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">My Requisitions</h3>
              <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                {formatCurrencyMWK(myRequisitions.this_month_total || 0)}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">This month</p>
              <div className="mt-4 flex flex-wrap gap-4">
                <div>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                    {Number(myRequisitions.pending_count || 0)}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Pending</p>
                </div>
                <div>
                  <span className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400">
                    {Number(myRequisitions.approved_count || 0)}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Approved</p>
                </div>
                <div>
                  <span className="text-2xl font-semibold text-red-600 dark:text-red-400">
                    {Number(myRequisitions.rejected_count || 0)}
                  </span>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Rejected</p>
                </div>
              </div>
            </Card>
          )}
          {lastPayroll && (
            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Last Payroll</h3>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs font-medium dark:bg-emerald-900/30 dark:text-emerald-300">
                  {lastPayroll.status}
                </span>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {lastPayroll.period_start} → {lastPayroll.period_end}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Gross Total</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {formatCurrencyMWK(Number(lastPayroll.gross_total || 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Net Total</p>
                  <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrencyMWK(Number(lastPayroll.net_total || 0))}
                  </p>
                </div>
              </div>
            </Card>
          )}
          {incentiveSummary && (
            <IncentiveSummary
              stats={incentiveSummary}
              period={{ year: new Date().getFullYear(), month: new Date().getMonth() + 1 }}
              canCalculate={true}
            />
          )}
        </div>

        {/* Recent Activity */}
        {recent.length > 0 && (
          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Activity</h3>
            <div className="space-y-3">
              {recent.map((r, idx) => (
                <div
                  key={`${r.type}-${r.id}-${idx}`}
                  className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100">
                      {r.type === 'expense' ? 'Expense' : 'Invoice'} #{r.id}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {r.user ? `${r.user} • ` : ''}
                      {r.date}
                    </p>
                  </div>
                  <div className="shrink-0 text-left sm:text-right">
                    <p
                      className={`font-medium ${r.type === 'expense' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}
                    >
                      {formatCurrencyMWK(r.amount || 0)}
                    </p>
                    {r.status && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-700 dark:text-gray-400">
                        {r.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
