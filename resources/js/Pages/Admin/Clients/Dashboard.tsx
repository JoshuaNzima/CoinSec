import React, { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { StatCard } from '@/Components/ui/StatCard';
import { formatCurrencyMWK, formatDistanceToNow } from '@/Components/format';
import {
  BarChartFixed as BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainerFixed as ResponsiveContainer,
  PieChartFixed as PieChart,
  Pie,
  Cell,
  Legend,
  AreaChartFixed as AreaChart,
  Area,
} from '@/Components/ui/recharts-fixed';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import type { TooltipValueType } from 'recharts';


// ── Types ────────────────────────────────────────────────────────────
interface KPIs {
  total_clients: number;
  active_clients: number;
  inactive_clients: number;
  total_sites: number;
  active_sites: number;
  new_clients_this_month: number;
  mrr: number;
  total_outstanding: number;
  total_paid: number;
  total_due: number;
  overdue_count: number;
}

interface RevenueTrendPoint {
  month: string;
  paid: number;
  due: number;
}
interface GrowthPoint {
  month: string;
  count: number;
}
interface PieSlice {
  name: string;
  value: number;
  color: string;
}
interface ZoneEntry {
  zone: string;
  count: number;
}
interface SiteTypeEntry {
  type: string;
  count: number;
}
interface TopClient {
  id: number;
  name: string;
  monthly_rate: number;
  outstanding: number;
}
interface OverdueClient {
  id: number;
  name: string;
  contact_person: string | null;
  phone: string | null;
  outstanding_amount: number;
  outstanding_months: number;
}
interface IncompleteBillingClient {
  id: number;
  name: string;
  missing: string[];
}
interface RecentPayment {
  id: number;
  client_name: string;
  amount_paid: number;
  month: number;
  year: number;
  paid_at: string | null;
}

interface DashboardProps {
  kpis: KPIs;
  revenueTrend: RevenueTrendPoint[];
  clientGrowth: GrowthPoint[];
  paymentDistribution: PieSlice[];
  statusDistribution: PieSlice[];
  zoneDistribution: ZoneEntry[];
  sitesByType: SiteTypeEntry[];
  topClientsByRevenue: TopClient[];
  overdueClients: OverdueClient[];
  incompleteBilling: IncompleteBillingClient[];
  recentPayments: RecentPayment[];
}

// ── Helpers ──────────────────────────────────────────────────────────
const MONTH_NAMES = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthYear(m: number, y: number): string {
  return `${MONTH_NAMES[m] ?? m} ${y}`;
}

function formatChartAmount(value: TooltipValueType | undefined): string {
  const amount = typeof value === 'number' || typeof value === 'string' ? value : value?.[0] ?? 0;
  return formatCurrencyMWK(amount);
}

// ── Custom tooltip styles ────────────────────────────────────────────
const chartTooltipStyle = {
  contentStyle: {
    background: '#1f2937',
    border: '1px solid #374151',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#f3f4f6',
  },
  itemStyle: { color: '#e5e7eb' },
  labelStyle: { color: '#9ca3af', marginBottom: '4px' },
};

// ── Mini inline charts for stat cards ────────────────────────────────
const SparkLine: React.FC<{ data: number[]; color: string; height?: number }> = ({ data, color, height = 40 }) => {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - ((v - min) / range) * 100}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" className={`w-full`} style={{ height }}>
      <polyline fill="none" stroke={color} strokeWidth="2" points={points} />
    </svg>
  );
};

// ── Component ────────────────────────────────────────────────────────
export default function ClientsDashboard({
  kpis,
  revenueTrend,
  clientGrowth,
  paymentDistribution,
  statusDistribution,
  zoneDistribution,
  sitesByType,
  topClientsByRevenue,
  overdueClients,
  incompleteBilling,
  recentPayments,
}: DashboardProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const revenueSparkData = revenueTrend.map((p) => p.paid);
  const growthSparkData = clientGrowth.map((p) => p.count);

  return (
    <AuthenticatedLayout header="Clients Dashboard">
      <Head title="Clients Dashboard" />
      <PageContainer>
        <PageHeader title={"Clients Dashboard"} />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* ── Hero Header ─────────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-red-900 via-red-800 to-red-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/10 rounded-lg backdrop-blur-sm">
                    <IconMapper name="BarChart3" size={24} className="text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold">Clients Analytics</h1>
                    <p className="text-red-100 text-sm mt-0.5">Revenue, growth & portfolio health</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button asChild variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <Link href={safeRoute('admin.clients.index')}>
                    <IconMapper name="Users" size={18} className="mr-2" />
                    Client List
                  </Link>
                </Button>
                <Button asChild variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20">
                  <Link href={safeRoute('admin.payments.index')}>
                    <IconMapper name="DollarSign" size={18} className="mr-2" />
                    Payments
                  </Link>
                </Button>
                <div className="text-right hidden sm:block">
                  <p className="text-2xl font-mono font-semibold">
                    {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="text-red-200 text-xs">
                    {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* ── KPI Row ───────────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            <StatCard
              icon={<IconMapper name="Users" size={20} />}
              title="Total Clients"
              value={kpis.total_clients}
              subtitle={`${kpis.active_clients} active`}
              color="blue"
            />
            <StatCard
              icon={<IconMapper name="Building2" size={20} />}
              title="Active Sites"
              value={kpis.active_sites}
              subtitle={`${kpis.total_sites} total`}
              color="green"
            />
            <StatCard
              icon={<IconMapper name="DollarSign" size={20} />}
              title="MRR"
              value={kpis.mrr}
              subtitle="Monthly recurring"
              color="emerald"
            />
            <StatCard
              icon={<IconMapper name="Wallet" size={20} />}
              title="Outstanding"
              value={kpis.total_outstanding}
              subtitle={`${kpis.overdue_count} overdue clients`}
              color={kpis.overdue_count > 0 ? 'amber' : 'green'}
            />
            <StatCard
              icon={<IconMapper name="Clock" size={20} />}
              title="New This Month"
              value={kpis.new_clients_this_month}
              subtitle="Client acquisitions"
              color="purple"
            />
            <StatCard
              icon={<IconMapper name="CheckCircle" size={20} />}
              title="Collected (YTD)"
              value={kpis.total_paid}
              subtitle={`${Math.round((kpis.total_paid / (kpis.total_due || 1)) * 100)}% of due`}
              color="cyan"
            />
          </div>

          {/* ── Revenue Trend + Client Growth ─────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Trend */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="TrendingUp" size={20} className="text-emerald-600" />
                Revenue Trend (12 Months)
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={revenueTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    {...chartTooltipStyle}
                    formatter={(value: TooltipValueType | undefined) => [formatChartAmount(value), '']}
                  />
                  <Area type="monotone" dataKey="paid" stroke="#10b981" fill="#10b98120" name="Paid" strokeWidth={2} />
                  <Area
                    type="monotone"
                    dataKey="due"
                    stroke="#f59e0b"
                    fill="#f59e0b20"
                    name="Total Due"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>

            {/* Client Growth */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="Users" size={20} className="text-blue-600" />
                Client Growth (12 Months)
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={clientGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" allowDecimals={false} />
                  <Tooltip
                    {...chartTooltipStyle}
                    formatter={(value: TooltipValueType | undefined) => [value ?? 0, 'New Clients']}
                  />
                  <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]} name="New Clients" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* ── Payment Status + Zone Distribution ────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Payment Status Pie */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-2">
                <IconMapper name="PieChart" size={20} className="text-purple-600" />
                Payment Status
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={paymentDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {paymentDistribution.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip {...chartTooltipStyle} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            {/* Zone Distribution */}
            <Card className="p-4 sm:p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="MapPin" size={20} className="text-blue-600" />
                Sites by Zone
              </h3>
              {zoneDistribution.length === 0 ? (
                <p className="text-gray-400 text-center py-10">No sites assigned to zones</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={zoneDistribution} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9ca3af" allowDecimals={false} />
                    <YAxis dataKey="zone" type="category" tick={{ fontSize: 12 }} stroke="#9ca3af" width={100} />
                    <Tooltip
                      {...chartTooltipStyle}
                      formatter={(value: TooltipValueType | undefined) => [value ?? 0, 'Sites']}
                    />
                    <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Sites" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>

          {/* ── Top Clients + Overdue ─────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Clients by Revenue */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="Star" size={20} className="text-yellow-600" />
                Top Clients by Revenue
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {topClientsByRevenue.map((c, i) => (
                  <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-sm font-bold text-gray-400 w-6">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">{c.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{formatCurrencyMWK(c.monthly_rate)}/mo</p>
                    </div>
                    {c.outstanding > 0 && (
                      <Badge className="bg-rose-100 text-rose-800 text-xs">
                        {formatCurrencyMWK(c.outstanding)} due
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Overdue Clients */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="AlertTriangle" size={20} className="text-red-600" />
                Overdue Clients (3+ Months)
              </h3>
              {overdueClients.length === 0 ? (
                <div className="text-center py-10">
                  <IconMapper name="CheckCircle" size={32} className="mx-auto text-emerald-300 mb-2" />
                  <p className="text-gray-500 dark:text-gray-400">All clients are up to date</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {overdueClients.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-3 bg-rose-50 dark:bg-rose-950/20 rounded-lg border border-rose-200 dark:border-rose-800"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">{c.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{c.contact_person ?? 'No contact'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-rose-700 dark:text-rose-400">
                          {formatCurrencyMWK(c.outstanding_amount)}
                        </p>
                        <p className="text-xs text-rose-600 dark:text-rose-400">{c.outstanding_months} months</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* ── Incomplete Billing + Recent Payments ──────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Incomplete Billing */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="FileWarning" size={20} className="text-amber-600" />
                Clients with Incomplete Billing
              </h3>
              {incompleteBilling.length === 0 ? (
                <div className="text-center py-10">
                  <IconMapper name="CheckCircle" size={32} className="mx-auto text-emerald-300 mb-2" />
                  <p className="text-gray-500 dark:text-gray-400">All billing info complete</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {incompleteBilling.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800"
                    >
                      <p className="font-medium text-sm text-gray-900 dark:text-gray-100">{c.name}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {c.missing.map((m) => (
                          <Badge key={m} className="bg-amber-100 text-amber-800 text-xs">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Recent Payments */}
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="CreditCard" size={20} className="text-emerald-600" />
                Recent Payments
              </h3>
              {recentPayments.length === 0 ? (
                <p className="text-gray-400 text-center py-10">No recent payments</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {recentPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">{p.client_name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatMonthYear(p.month, p.year)}
                          {p.paid_at && <> &middot; {formatDistanceToNow(p.paid_at)}</>}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 shrink-0 ml-2">
                        {formatCurrencyMWK(p.amount_paid)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* ── Sites by Type ─────────────────────────────────────── */}
          {sitesByType.length > 0 && (
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2 mb-4">
                <IconMapper name="Building" size={20} className="text-purple-600" />
                Sites by Type
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={sitesByType}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="type" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#9ca3af" allowDecimals={false} />
                  <Tooltip
                    {...chartTooltipStyle}
                    formatter={(value: TooltipValueType | undefined) => [value ?? 0, 'Sites']}
                  />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Sites" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          )}
        </div>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
