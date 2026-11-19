import React, { useState, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { StatCard } from '@/Components/ui/StatCard';
import { Card } from '@/Components/ui/card';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import FinanceDrilldownPanel from '@/Components/FinanceDrilldownPanel';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

const ResponsiveContainerFixed = ResponsiveContainer as unknown as React.ComponentType<any>;
const CartesianGridFixed = CartesianGrid as unknown as React.ComponentType<any>;
const XAxisFixed = XAxis as unknown as React.ComponentType<any>;
const YAxisFixed = YAxis as unknown as React.ComponentType<any>;
const AreaFixed = Area as unknown as React.ComponentType<any>;
const TooltipFixed = Tooltip as unknown as React.ComponentType<any>;
const AreaChartFixed = AreaChart as unknown as React.ComponentType<any>;
const PieChartFixed = PieChart as unknown as React.ComponentType<any>;
const PieFixed = Pie as unknown as React.ComponentType<any>;
const CellFixed = Cell as unknown as React.ComponentType<any>;
const LegendFixed = Legend as unknown as React.ComponentType<any>;

interface BudgetItem {
  id: number;
  name: string;
  category: string;
  budgeted_amount: number;
  spent: number;
  committed: number;
  used: number;
  remaining: number;
  percentageSpent: number;
  isExceeded: boolean;
}

interface AgingData {
  current: number;
  one_to_30: number;
  thirty_one_to_60: number;
  sixty_one_to_90: number;
  over_90: number;
}

interface TopCategory {
  category: string;
  total: number;
}

interface PaymentMethodItem {
  method: string;
  total: number;
}

interface Kpis {
  invoices_count: number;
  pending_expenses_count: number;
  pending_expenses_amount: number;
  approved_expenses_count: number;
  approved_expenses_amount: number;
  avg_invoice: number;
  collection_rate: number;
  upcoming_due_30d: number;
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
  months: string[];
  monthlyRevenue: number[];
  monthlyExpenses: number[];
  monthlyPendingExpenses: number[];
  budgets: BudgetItem[];
  kpis: Kpis;
  aging: AgingData;
  topCategories: TopCategory[];
  paymentMethodBreakdown?: PaymentMethodItem[];
}

const PAYMENT_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

export default function FinanceAnalytics(props: Props) {
  const {
    auth,
    months = [],
    monthlyRevenue = [],
    monthlyExpenses = [],
    monthlyPendingExpenses = [],
    budgets = [],
    kpis = {} as Kpis,
    aging = {} as AgingData,
    topCategories = [],
    paymentMethodBreakdown = [],
  } = props;

  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalData, setModalData] = useState<any | null>(null);

  const budgetStats = useMemo(() => {
    let exceeded = 0;
    let critical = 0;
    (budgets || []).forEach((b) => {
      const pct = Number(b.percentageSpent || 0);
      if (b.isExceeded) exceeded += 1;
      else if (pct >= 80) critical += 1;
    });
    return { total: budgets.length, exceeded, critical };
  }, [budgets]);

  const chartData = useMemo(() => {
    return months.map((month, idx) => ({
      name: month,
      revenue: monthlyRevenue[idx] || 0,
      expenses: monthlyExpenses[idx] || 0,
      pendingExpenses: monthlyPendingExpenses[idx] || 0,
    }));
  }, [months, monthlyRevenue, monthlyExpenses, monthlyPendingExpenses]);

  const handleChartClick = (data: any) => {
    if (data && data.activeLabel) {
      const idx = months.indexOf(data.activeLabel);
      if (idx >= 0) handleMonthClick(idx);
    }
  };

  const handleMonthClick = async (index: number) => {
    const label = months[index];
    if (!label) return;
    const parts = label.split(' ');
    const monthName = parts[0];
    const year = Number(parts[1]);
    const month = new Date(`${monthName} 1, ${year}`).getMonth() + 1;
    setModalTitle(`Details — ${label}`);
    setModalOpen(true);
    setModalData(null);
    try {
      const res = await fetch(safeRoute('finance.drilldown.month', { year, month }), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to load');
      const json = await res.json();
      setModalData(json);
    } catch {
      setModalData({ error: 'Could not load details.' });
    }
  };

  const handleBudgetClick = async (budgetId: number, budgetName?: string) => {
    setModalTitle(`Budget — ${budgetName ?? budgetId}`);
    setModalOpen(true);
    setModalData(null);
    try {
      const res = await fetch(safeRoute('finance.drilldown.budget', budgetId), {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to load');
      const json = await res.json();
      setModalData(json);
    } catch {
      setModalData({ error: 'Could not load budget details.' });
    }
  };

  const formatPercent = (value: number) => `${Math.round((value || 0) * 100)}%`;

  return (
    <AuthenticatedLayout header="Finance Analytics" user={auth?.user}>
      <Head title="Finance Analytics" />
      <PageContainer>
        <PageHeader
          title="Finance analytics"
          description="Revenue, approved expenses, pending requisitions, budgets, and aging analysis."
        />

        {/* KPI Stats */}
        <StatGrid columns={6}>
          <StatCard
            icon={<IconMapper name="FileText" size={20} />}
            title="Invoices"
            value={kpis.invoices_count || 0}
            subtitle="Total count"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Clock" size={20} />}
            title="Pending Expenses"
            value={kpis.pending_expenses_count || 0}
            subtitle={`${formatCurrencyMWK(kpis.pending_expenses_amount || 0)} awaiting approval`}
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="TrendingDown" size={20} />}
            title="Approved Expenses"
            value={kpis.approved_expenses_count || 0}
            subtitle={formatCurrencyMWK(kpis.approved_expenses_amount || 0)}
            color="red"
          />
          <StatCard
            icon={<IconMapper name="Calculator" size={20} />}
            title="Avg Invoice"
            value={kpis.avg_invoice || 0}
            subtitle="Per invoice"
            color="cyan"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="Percent" size={20} />}
            title="Collection Rate"
            value={formatPercent(kpis.collection_rate || 0)}
            subtitle="Paid vs invoiced"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="Calendar" size={20} />}
            title="Due Next 30d"
            value={kpis.upcoming_due_30d || 0}
            subtitle="Upcoming payments"
            color="purple"
            isCurrency
          />
        </StatGrid>

        {/* Revenue vs Expenses Chart */}
        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Revenue vs Expenses (Last 12 months)
          </h2>
          <div className="h-80">
            <ResponsiveContainerFixed width="100%" height="100%">
              <AreaChartFixed data={chartData} onClick={handleChartClick}>
                <CartesianGridFixed strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                <XAxisFixed dataKey="name" stroke="#6B7280" fontSize={12} />
                <YAxisFixed
                  stroke="#6B7280"
                  fontSize={12}
                  tickFormatter={(v: number) => `MWK ${(v / 1000000).toFixed(1)}M`}
                />
                <TooltipFixed
                  contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                  formatter={(value: number) => formatCurrencyMWK(value)}
                />
                <AreaFixed
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.1}
                  strokeWidth={2}
                  name="Revenue (Paid)"
                />
                <AreaFixed
                  type="monotone"
                  dataKey="expenses"
                  stroke="#ef4444"
                  fill="#ef4444"
                  fillOpacity={0.1}
                  strokeWidth={2}
                  name="Expenses (Approved)"
                />
                <AreaFixed
                  type="monotone"
                  dataKey="pendingExpenses"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.04}
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  name="Expense Requests (Pending)"
                />
              </AreaChartFixed>
            </ResponsiveContainerFixed>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
            Click on chart points to drill down
          </p>
        </Card>

        {/* Budgets & A/R Aging */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Active Budgets</h3>
              {budgets.length > 0 && (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {budgetStats.exceeded} exceeded / {budgetStats.critical} at risk
                </span>
              )}
            </div>
            <div className="space-y-3">
              {budgets.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No active budgets</div>
              )}
              {budgets.map((b) => {
                const pct = Number(b.percentageSpent || 0);
                const isExceeded = !!b.isExceeded;
                const isCritical = !isExceeded && pct >= 80;
                return (
                  <div
                    key={b.id}
                    className={`p-4 rounded-lg border ${
                      isExceeded
                        ? 'border-red-200 bg-red-50 dark:border-red-500/30 dark:bg-red-500/10'
                        : isCritical
                          ? 'border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10'
                          : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800'
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{b.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{b.category}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{formatCurrencyMWK(b.budgeted_amount || 0)}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Budgeted</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          style={{ width: `${Math.min(100, pct)}%` }}
                          className={`h-2 rounded-full ${
                            isExceeded ? 'bg-red-500' : isCritical ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                        />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-xs text-gray-500 dark:text-gray-400">{pct.toFixed(0)}% used</span>
                        <span className="text-xs font-medium">
                          {formatCurrencyMWK(b.spent || 0)} spent · {formatCurrencyMWK(b.committed || 0)} committed
                        </span>
                      </div>
                    </div>
                    {isExceeded && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-2 font-medium">Budget exceeded</p>
                    )}
                    {!isExceeded && isCritical && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 font-medium">
                        At or above 80% of budget
                      </p>
                    )}
                    <button
                      onClick={() => handleBudgetClick(b.id, b.name)}
                      className="mt-2 text-xs px-3 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                    >
                      View details
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">A/R Aging</h3>
            <div className="space-y-3">
              {[
                { label: 'Current', value: aging.current || 0, color: 'text-emerald-600' },
                { label: '1–30 days', value: aging.one_to_30 || 0, color: 'text-blue-600' },
                { label: '31–60 days', value: aging.thirty_one_to_60 || 0, color: 'text-amber-600' },
                { label: '61–90 days', value: aging.sixty_one_to_90 || 0, color: 'text-orange-600' },
                { label: '90+ days', value: aging.over_90 || 0, color: 'text-red-600' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700 last:border-0"
                >
                  <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                  <span
                    className={`font-medium ${item.color} dark:${item.color.replace('text-', 'text-').replace('600', '400')}`}
                  >
                    {formatCurrencyMWK(item.value)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Top Requisition Categories */}
        <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Top Requisition Categories</h3>
          {topCategories.length === 0 ? (
            <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">No data available</div>
          ) : (
            <div className="space-y-2">
              {topCategories.map((c, idx) => (
                <div
                  key={c.category}
                  className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold dark:bg-red-900/30 dark:text-red-400">
                      {idx + 1}
                    </span>
                    <span className="text-sm text-gray-700 dark:text-gray-300">
                      {String(c.category).replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{formatCurrencyMWK(c.total)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Payment Method Breakdown */}
        {paymentMethodBreakdown.length > 0 && (
          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Payment Method Breakdown</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="h-64">
                <ResponsiveContainerFixed width="100%" height="100%">
                  <PieChartFixed>
                    <PieFixed
                      data={paymentMethodBreakdown}
                      dataKey="total"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={(entry: any) => String(entry.method || '').replace(/_/g, ' ')}
                    >
                      {paymentMethodBreakdown.map((entry, index) => (
                        <CellFixed key={`cell-${index}`} fill={PAYMENT_COLORS[index % PAYMENT_COLORS.length]} />
                      ))}
                    </PieFixed>
                    <TooltipFixed
                      contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px' }}
                      formatter={(value: number) => formatCurrencyMWK(value)}
                    />
                    <LegendFixed />
                  </PieChartFixed>
                </ResponsiveContainerFixed>
              </div>
              <div className="space-y-2">
                {paymentMethodBreakdown.map((item, index) => (
                  <div
                    key={item.method}
                    className="flex justify-between items-center p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: PAYMENT_COLORS[index % PAYMENT_COLORS.length] }}
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                        {String(item.method || '').replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {formatCurrencyMWK(item.total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}
        <FinanceDrilldownPanel
          open={modalOpen}
          title={modalTitle}
          data={modalData}
          onClose={() => setModalOpen(false)}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
