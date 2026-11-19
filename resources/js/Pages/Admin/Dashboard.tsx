import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import StatCard from '@/Components/ui/StatCard';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import useCounters from '@/Hooks/useCounters';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

type Stats = {
  total_guards?: number;
  active_guards?: number;
  on_duty_today?: number;
  total_users?: number;
  active_clients?: number;
  total_sites?: number;
  shifts_today?: number;
  attendance_rate?: number;
};

interface DashboardProps {
  stats?: Stats;
  attendanceTrend?: Array<{ date: string; present: number; absent?: number }>;
  recentActivity?: Array<{ id: string | number; message: string; time: string; type: string }>;
  ops_analytics?: {
    date?: string;
    downs_open?: number;
    downs_escalated?: number;
    attendance_checked_in_today?: number;
    deployments_today?: number;
  };
  recognizedRevenueYtd?: number;
  coverageSummary?: {
    guards_deployed_today?: number;
    guards_required_total?: number;
    sites_covered_today?: number;
    sites_total?: number;
    guards_coverage_pct?: number;
    sites_coverage_pct?: number;
  };
  auth?: {
    user?: {
      id: number;
      name: string;
      email: string;
      roles?: string[];
      permissions?: string[];
    };
  };
  paymentsSummary?: {
    clients_with_outstanding?: number;
    outstanding_value?: number;
    total_clients?: number;
  };
  modules?: Array<{ name: string; display_name?: string; is_active?: boolean; color?: string; icon?: string }>;
  systemHealth?: { database?: string; cache?: string; queue?: string; storage?: number | null };
  approvalsPending?: number;
  kpis?: {
    finance?: Record<string, number | string | null | undefined>;
  };
}

const dashboardSections = [
  { title: 'Operations', description: 'Attendance, deployment and coverage', icon: 'Activity', route: 'admin.dashboard.operations', color: 'bg-emerald-600' },
  { title: 'Human Resources', description: 'Guard and user workforce metrics', icon: 'Users', route: 'admin.dashboard.hr-metrics', color: 'bg-purple-600' },
  { title: 'Finance', description: 'Collections and financial health', icon: 'Wallet', route: 'admin.dashboard.finance-snapshot', color: 'bg-blue-600' },
  { title: 'Control Room', description: 'Incidents, scans and live operations', icon: 'Monitor', route: 'admin.dashboard.control-room', color: 'bg-red-600' },
  { title: 'Assets', description: 'Asset categories and maintenance', icon: 'Boxes', route: 'admin.dashboard.assets', color: 'bg-amber-600' },
  { title: 'Incentives', description: 'Supervisor incentives and rewards', icon: 'Award', route: 'admin.dashboard.incentives', color: 'bg-cyan-600' },
  { title: 'Analytics', description: 'Cross-module indicators and reports', icon: 'BarChart3', route: 'admin.dashboard.analytics', color: 'bg-indigo-600' },
];

const quickActions = [
  { title: 'Clients', description: 'Manage client accounts', icon: 'Building2', route: 'admin.clients.index' },
  { title: 'Services', description: 'Manage security services', icon: 'Package', route: 'admin.services.index' },
  { title: 'Users', description: 'Manage system users', icon: 'Users', route: 'admin.users.index' },
  { title: 'Approvals', description: 'Review pending approvals', icon: 'CheckCircle', route: 'admin.approvals.index' },
  { title: 'Payments', description: 'Check client payments', icon: 'DollarSign', route: 'admin.payments.index' },
  { title: 'Settings', description: 'Configure system settings', icon: 'Settings', route: 'admin.settings.index' },
];

export default function Dashboard({
  stats = {},
  attendanceTrend = [],
  recentActivity = [],
  ops_analytics = {},
  recognizedRevenueYtd = 0,
  coverageSummary = {},
  auth = {},
  paymentsSummary = {},
  modules = [],
  systemHealth = {},
  approvalsPending = 0,
  kpis = {},
}: DashboardProps) {
  const { counters } = useCounters(undefined, ['sidebar', 'attendance'] as const);
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <AuthenticatedLayout header="Admin Dashboard" user={auth.user}>
      <Head title="Admin Dashboard" />
      <PageContainer>
        <PageHeader title="Admin Dashboard" />
        <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

        <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <section className="flex flex-col gap-5 rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 p-6 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-center gap-4">
              <span className="rounded-xl bg-white/10 p-4">
                <IconMapper name="LayoutDashboard" size={30} />
              </span>
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">Admin Command Center</h1>
                <p className="mt-1 text-red-100">System administration and operations overview</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-white/15 px-4 py-2 transition hover:bg-white/25 sm:self-auto"
            >
              <IconMapper name="ScanLine" size={18} />
              Scan QR
            </button>
          </section>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<IconMapper name="ShieldCheck" size={20} />}
              title="Total Guards"
              value={stats.total_guards ?? 0}
              subtitle={`${stats.active_guards ?? 0} active`}
              color="blue"
            />
            <StatCard
              icon={<IconMapper name="Building2" size={20} />}
              title="Active Clients"
              value={stats.active_clients ?? 0}
              subtitle={`${paymentsSummary.total_clients ?? stats.active_clients ?? 0} total clients`}
              color="green"
            />
            <StatCard
              icon={<IconMapper name="CheckCircle2" size={20} />}
              title="Pending Approvals"
              value={approvalsPending}
              subtitle="Require your attention"
              color="amber"
            />
            <StatCard
              icon={<IconMapper name="DollarSign" size={20} />}
              title="Revenue YTD"
              value={recognizedRevenueYtd}
              subtitle="Year to date"
              color="emerald"
              isCurrency
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Operations Today</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {ops_analytics.date ?? new Date().toLocaleDateString()}
                  </p>
                </div>
                <Link className="text-sm text-coin-700 hover:text-coin-800" href={safeRoute('admin.dashboard.operations')}>
                  Operations details
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  <div className="text-sm text-gray-500">On duty</div>
                  <div className="mt-1 text-2xl font-semibold">{stats.on_duty_today ?? 0}</div>
                </div>
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  <div className="text-sm text-gray-500">Open downs</div>
                  <div className="mt-1 text-2xl font-semibold">{counters?.downs_open ?? ops_analytics.downs_open ?? 0}</div>
                </div>
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  <div className="text-sm text-gray-500">Escalated</div>
                  <div className="mt-1 text-2xl font-semibold">{counters?.downs_escalated ?? ops_analytics.downs_escalated ?? 0}</div>
                </div>
                <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                  <div className="text-sm text-gray-500">Deployments</div>
                  <div className="mt-1 text-2xl font-semibold">{counters?.deployments_today ?? ops_analytics.deployments_today ?? 0}</div>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {attendanceTrend.slice(-5).map((point) => (
                  <div key={point.date} className="flex items-center gap-3 text-sm">
                    <span className="w-16 shrink-0 text-gray-500">{point.date}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.min(
                            100,
                            stats.active_guards ? (point.present / stats.active_guards) * 100 : 0,
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="w-16 text-right">{point.present} present</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Client Snapshot</h2>
                <Link className="text-sm text-coin-700" href={safeRoute('admin.clients.index')}>View all</Link>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Active Clients</span><strong>{stats.active_clients ?? 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Outstanding</span>
                  <strong>{formatCurrencyMWK(paymentsSummary.outstanding_value ?? 0)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Clients Overdue</span>
                  <strong>{paymentsSummary.clients_with_outstanding ?? 0}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Collection Rate</span>
                  <strong>{kpis.finance?.collection_rate ?? 0}%</strong>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">Coverage Snapshot</h2>
                <Link className="text-sm text-coin-700" href={safeRoute('admin.dashboard.operations')}>Full metrics</Link>
              </div>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div><div className="text-sm text-gray-500">Guards deployed</div><div className="mt-1 text-xl font-semibold">{coverageSummary.guards_deployed_today ?? 0}</div></div>
                <div><div className="text-sm text-gray-500">Guards required</div><div className="mt-1 text-xl font-semibold">{coverageSummary.guards_required_total ?? 0}</div></div>
                <div><div className="text-sm text-gray-500">Sites covered</div><div className="mt-1 text-xl font-semibold">{coverageSummary.sites_covered_today ?? 0}</div></div>
                <div><div className="text-sm text-gray-500">Site coverage</div><div className="mt-1 text-xl font-semibold">{coverageSummary.sites_coverage_pct ?? 0}%</div></div>
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="mb-4 font-semibold">System Health</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span>Database</span><span>{systemHealth.database ?? 'unknown'}</span></div>
                <div className="flex justify-between"><span>Cache</span><span>{systemHealth.cache ?? 'unknown'}</span></div>
                <div className="flex justify-between"><span>Queue</span><span>{systemHealth.queue ?? 'unknown'}</span></div>
                <div className="flex justify-between"><span>Storage used</span><span>{systemHealth.storage == null ? 'unknown' : `${systemHealth.storage}%`}</span></div>
              </div>
            </Card>
          </div>

          <section>
            <h2 className="mb-4 text-lg font-semibold">Dashboard Sections</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {dashboardSections.map((item) => (
                <Link
                  key={item.route}
                  href={safeRoute(item.route)}
                  className="flex gap-4 rounded-xl border border-gray-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white ${item.color}`}>
                    <IconMapper name={item.icon} size={20} />
                  </span>
                  <span>
                    <span className="block font-medium">{item.title}</span>
                    <span className="mt-1 block text-sm text-gray-500">{item.description}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              {quickActions.map((action) => (
                <Link
                  key={action.route}
                  href={safeRoute(action.route)}
                  className="rounded-lg border border-gray-200 bg-white p-4 transition hover:border-coin-500 dark:border-gray-800 dark:bg-gray-900"
                >
                  <IconMapper name={action.icon} size={20} className="mb-3 text-coin-700" />
                  <span className="block font-medium">{action.title}</span>
                  <span className="mt-1 block text-xs text-gray-500">{action.description}</span>
                </Link>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="mb-4 font-semibold">Recent Activity</h2>
              {recentActivity.length === 0 ? (
                <p className="text-sm text-gray-500">No recent activity to display.</p>
              ) : (
                <div className="space-y-3">
                  {recentActivity.slice(0, 8).map((activity) => (
                    <div key={activity.id} className="flex items-start justify-between gap-4 border-b pb-3 last:border-0 dark:border-gray-800">
                      <div className="flex items-center gap-3">
                        <IconMapper name={activity.type === 'check_in' ? 'LogIn' : 'Activity'} size={16} />
                        <span className="text-sm">{activity.message}</span>
                      </div>
                      <time className="shrink-0 text-xs text-gray-500">{activity.time}</time>
                    </div>
                  ))}
                </div>
              )}
            </Card>
            <Card className="p-6">
              <h2 className="mb-4 font-semibold">Active Modules</h2>
              {modules.length === 0 ? (
                <p className="text-sm text-gray-500">No module status available.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {modules.filter((module) => module.is_active).map((module) => (
                    <div key={module.name} className="flex items-center gap-2 rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
                      <IconMapper name={module.icon ?? 'Grid'} size={16} />
                      <span>{module.display_name ?? module.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
