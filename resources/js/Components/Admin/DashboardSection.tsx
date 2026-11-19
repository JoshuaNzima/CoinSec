import { Link } from '@inertiajs/react';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from '@/Components/ui/recharts-fixed';
import { safeRoute } from '@/utils/route';

type KpiValues = Record<string, number | string | null | undefined>;

export interface DashboardSectionProps {
  section: 'operations' | 'hr' | 'finance' | 'controlRoom' | 'assets' | 'incentives' | 'analytics';
  stats?: {
    total_guards?: number;
    active_guards?: number;
    on_duty_today?: number;
    total_users?: number;
    active_clients?: number;
    total_sites?: number;
    shifts_today?: number;
    attendance_rate?: number;
  };
  attendanceTrend?: Array<{ date: string; present: number; absent?: number }>;
  zoneCoverage?: Array<{ date: string; coverage: number }>;
  coverageSummary?: {
    guards_deployed_today?: number;
    guards_required_total?: number;
    sites_covered_today?: number;
    sites_total?: number;
    guards_coverage_pct?: number;
    sites_coverage_pct?: number;
  };
  topGuards?: Array<{ name: string; employee_id: string; attendance_rate: number }>;
  kpis?: {
    hr_users?: KpiValues;
    hr_guards?: KpiValues;
    finance?: KpiValues;
    control_room?: KpiValues;
    administration?: KpiValues;
    incentive_system?: KpiValues;
    cross_module?: KpiValues;
  };
  paymentsSummary?: {
    total_clients?: number;
    clients_with_outstanding?: number;
    outstanding_value?: number;
  };
  recognizedRevenueYtd?: number;
  ops_analytics?: {
    downs_open?: number;
    downs_escalated?: number;
    attendance_checked_in_today?: number;
    deployments_today?: number;
  };
  recentQrScans?: Array<{
    id: number;
    supervisor_name: string;
    site_name: string;
    client_name?: string;
    checkpoint_name?: string;
    scanned_at: string;
    location_quality?: string;
    location_verified?: boolean;
    gps_distance?: number | null;
  }>;
}

function Metric({ label, value, tone = 'text-gray-900 dark:text-gray-100' }: {
  label: string;
  value: string | number;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950/40 p-4">
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${tone}`}>{value}</div>
    </div>
  );
}

export default function DashboardSection(props: DashboardSectionProps) {
  const {
    section,
    stats = {},
    attendanceTrend = [],
    zoneCoverage = [],
    coverageSummary = {},
    topGuards = [],
    kpis = {},
    paymentsSummary = {},
    recognizedRevenueYtd = 0,
    ops_analytics = {},
    recentQrScans = [],
  } = props;

  if (section === 'operations') {
    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Metric label="Total Guards" value={stats.total_guards ?? 0} />
            <Metric label="Active Guards" value={stats.active_guards ?? 0} />
            <Metric label="On Duty Now" value={stats.on_duty_today ?? 0} tone="text-emerald-600 dark:text-emerald-400" />
            <Metric label="Attendance Rate" value={`${stats.attendance_rate ?? 0}%`} />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h2 className="mb-3 text-sm font-semibold">Attendance (7 days)</h2>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={attendanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="present" stroke="#10b981" name="Present" strokeWidth={2} />
                  <Line type="monotone" dataKey="absent" stroke="#ef4444" name="Absent" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div>
              <h2 className="mb-3 text-sm font-semibold">Coverage (7 days)</h2>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={zoneCoverage}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                  <Tooltip formatter={(value) => `${value}%`} />
                  <Area type="monotone" dataKey="coverage" stroke="#e04b3f" fill="#e04b3f" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">Guards Coverage</h2>
            <div className="grid grid-cols-2 gap-4">
              <Metric label="Deployed Today" value={coverageSummary.guards_deployed_today ?? 0} />
              <Metric label="Required Total" value={coverageSummary.guards_required_total ?? 0} />
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={[{ name: 'Coverage', value: coverageSummary.guards_coverage_pct ?? 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card className="p-6">
            <h2 className="mb-4 font-semibold">Sites Coverage</h2>
            <div className="grid grid-cols-2 gap-4">
              <Metric label="Sites Covered" value={coverageSummary.sites_covered_today ?? 0} />
              <Metric label="Total Sites" value={coverageSummary.sites_total ?? 0} />
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={[{ name: 'Coverage', value: coverageSummary.sites_coverage_pct ?? 0 }]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="value" fill="#e04b3f" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Top Performing Guards</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {topGuards.slice(0, 6).map((guard) => (
              <div key={guard.employee_id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-800">
                <div className="font-medium">{guard.name}</div>
                <div className="text-sm text-gray-500">{guard.employee_id}</div>
                <div className="mt-2 text-sm">{guard.attendance_rate}% attendance</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (section === 'hr') {
    const guards = kpis.hr_guards ?? {};
    const users = kpis.hr_users ?? {};
    return (
      <Card className="space-y-6 p-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Metric label="Total Guards" value={Number(guards.total_guards ?? 0)} />
          <Metric label="Active Guards" value={Number(guards.active_guards ?? 0)} tone="text-emerald-600" />
          <Metric label="New This Month" value={Number(guards.new_guards_this_month ?? 0)} tone="text-blue-600" />
          <Metric label="Turnover Rate" value={`${guards.turnover_rate ?? 0}%`} tone="text-amber-600" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Guard Status Breakdown</h2>
            {['active', 'inactive', 'suspended'].map((status) => (
              <div key={status} className="flex justify-between border-b py-2 last:border-0 dark:border-gray-700">
                <span className="capitalize">{status}</span>
                <span>{guards[`${status}_guards`] ?? 0}</span>
              </div>
            ))}
          </Card>
          <Card className="p-4">
            <h2 className="mb-3 font-semibold">System Users</h2>
            <div className="flex justify-between border-b py-2 dark:border-gray-700">
              <span>Total Users</span><span>{users.total_users ?? 0}</span>
            </div>
            <div className="flex justify-between border-b py-2 dark:border-gray-700">
              <span>Active</span><span>{users.active_users ?? 0}</span>
            </div>
            <div className="flex justify-between py-2">
              <span>Training Compliance</span><span>{users.training_compliance ?? 0}%</span>
            </div>
          </Card>
        </div>
        <Link className="inline-flex items-center gap-2 text-sm text-coin-700" href={safeRoute('guards.index')}>
          <IconMapper name="Users" size={16} /> Manage Guards
        </Link>
      </Card>
    );
  }

  if (section === 'finance') {
    const finance = kpis.finance ?? {};
    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Metric label="Collection Rate" value={`${finance.collection_rate ?? 0}%`} tone="text-emerald-600" />
            <Metric label="Unpaid Invoices" value={Number(finance.unpaid_invoices_count ?? 0)} tone="text-red-600" />
            <Metric
              label="Outstanding Value"
              value={formatCurrencyMWK(Number(finance.unpaid_invoices_value ?? paymentsSummary.outstanding_value ?? 0))}
              tone="text-amber-600"
            />
            <Metric label="Revenue YTD" value={formatCurrencyMWK(recognizedRevenueYtd)} tone="text-blue-600" />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
            <Metric label="Clients" value={paymentsSummary.total_clients ?? 0} />
            <Metric label="Clients With Outstanding" value={paymentsSummary.clients_with_outstanding ?? 0} />
            <Metric label="Expenses This Month" value={formatCurrencyMWK(Number(finance.requisitions_mtd_total ?? 0))} />
          </div>
        </Card>
        <div className="flex flex-wrap gap-3">
          <Link className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white" href={safeRoute('finance.dashboard')}>Open Finance</Link>
          <Link className="rounded-md border px-4 py-2 text-sm" href={safeRoute('admin.payments.index')}>Client Payments</Link>
          <Link className="rounded-md border px-4 py-2 text-sm" href={safeRoute('finance.invoices.index')}>Invoices</Link>
        </div>
      </div>
    );
  }

  if (section === 'controlRoom') {
    const controlRoom = kpis.control_room ?? {};
    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Metric label="Guards On Duty" value={Number(controlRoom.guards_on_duty ?? 0)} tone="text-emerald-600" />
            <Metric label="Active Incidents" value={Number(controlRoom.active_incidents ?? 0)} tone="text-red-600" />
            <Metric label="Resolved Today" value={Number(controlRoom.resolved_incidents ?? 0)} tone="text-blue-600" />
            <Metric label="Today Scans" value={Number(controlRoom.today_scans ?? 0)} tone="text-purple-600" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="p-4">
              <h2 className="mb-3 font-semibold">Camera Status</h2>
              <div className="flex justify-between py-2"><span>Online</span><span>{controlRoom.cameras_online ?? 0}</span></div>
              <div className="flex justify-between py-2"><span>Offline</span><span>{controlRoom.cameras_offline ?? 0}</span></div>
              <div className="flex justify-between py-2"><span>Avg Response Time</span><span>{controlRoom.avg_response_time_min ?? 0} min</span></div>
            </Card>
            <Card className="p-4">
              <h2 className="mb-3 font-semibold">Today's Operations</h2>
              <div className="flex justify-between py-2"><span>Open Downs</span><span>{ops_analytics.downs_open ?? 0}</span></div>
              <div className="flex justify-between py-2"><span>Escalated</span><span>{ops_analytics.downs_escalated ?? 0}</span></div>
              <div className="flex justify-between py-2"><span>Checked In</span><span>{ops_analytics.attendance_checked_in_today ?? 0}</span></div>
              <div className="flex justify-between py-2"><span>Deployments</span><span>{ops_analytics.deployments_today ?? 0}</span></div>
            </Card>
          </div>
        </Card>
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">QR Scan History</h2>
            <span className="text-sm text-gray-500">{recentQrScans.length} recent scans</span>
          </div>
          {recentQrScans.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">No QR scans recorded today</p>
          ) : (
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {recentQrScans.map((scan) => (
                <div key={scan.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                  <div>
                    <div className="font-medium">{scan.supervisor_name}</div>
                    <div className="text-sm text-gray-500">
                      {scan.client_name ? `${scan.client_name} · ` : ''}{scan.site_name}
                      {scan.checkpoint_name ? ` · ${scan.checkpoint_name}` : ''}
                    </div>
                  </div>
                  <div className="text-right text-sm text-gray-500">
                    <div>{formatDateMW(undefined, scan.scanned_at)}</div>
                    <div>{scan.location_verified ? 'GPS verified' : scan.gps_distance == null ? scan.location_quality : `${scan.gps_distance}m`}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Link className="inline-flex items-center gap-2 text-sm text-coin-700" href={safeRoute('control-room.incidents.index')}>
          <IconMapper name="AlertTriangle" size={16} /> Incidents
        </Link>
      </div>
    );
  }

  if (section === 'assets') {
    const assets = kpis.administration ?? {};
    return (
      <Card className="space-y-6 p-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Metric label="Active Assets" value={Number(assets.assets_active ?? 0)} tone="text-emerald-600" />
          <Metric label="Under Maintenance" value={Number(assets.assets_maintenance ?? 0)} tone="text-amber-600" />
          <Metric label="Total Value" value={formatCurrencyMWK(Number(assets.assets_total_value ?? 0))} tone="text-blue-600" />
          <Metric label="Pending Requests" value={Number(assets.asset_requests_pending ?? 0)} tone="text-purple-600" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Asset Categories</h2>
            {[
              ['Vehicles', 'assets_vehicles'],
              ['Equipment', 'assets_equipment'],
              ['Technology', 'assets_tech'],
            ].map(([label, key]) => (
              <div key={key} className="flex justify-between border-b py-2 last:border-0 dark:border-gray-700">
                <span>{label}</span><span>{assets[key] ?? 0}</span>
              </div>
            ))}
          </Card>
          <Card className="p-4">
            <h2 className="mb-3 font-semibold">Maintenance Status</h2>
            {[
              ['Scheduled', 'maintenance_scheduled'],
              ['Overdue', 'maintenance_overdue'],
              ['Completed (Month)', 'maintenance_completed'],
            ].map(([label, key]) => (
              <div key={key} className="flex justify-between border-b py-2 last:border-0 dark:border-gray-700">
                <span>{label}</span><span>{assets[key] ?? 0}</span>
              </div>
            ))}
          </Card>
        </div>
        <Link className="inline-flex items-center gap-2 text-sm text-coin-700" href={safeRoute('assets.equipment.index')}>
          <IconMapper name="Wrench" size={16} /> Manage Equipment
        </Link>
      </Card>
    );
  }

  if (section === 'incentives') {
    const incentives = kpis.incentive_system ?? {};
    return (
      <Card className="space-y-6 p-6">
        <p className="text-sm text-gray-500">Supervisor incentives and performance rewards</p>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Metric label="Incentive Types" value={Number(incentives.total_types ?? 0)} />
          <Metric label="Pending Entries" value={Number(incentives.pending_entries ?? 0)} tone="text-amber-600" />
          <Metric label="Approved" value={Number(incentives.approved_entries ?? 0)} tone="text-emerald-600" />
          <Metric label="Pending Amount" value={formatCurrencyMWK(Number(incentives.pending_amount ?? 0))} tone="text-blue-600" />
        </div>
        <div className="flex gap-3">
          <Link className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white" href={safeRoute('admin.business-dev.incentives.index')}>Open Incentives</Link>
          <Link className="rounded-md border px-4 py-2 text-sm" href={safeRoute('admin.business-dev.incentives.profiles')}>Profiles</Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h2 className="mb-6 text-xl font-bold">Analytics &amp; Reports</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Attendance Rate" value={`${stats.attendance_rate ?? 0}%`} tone="text-emerald-600" />
        <Metric label="Coverage Rate" value={`${coverageSummary.sites_coverage_pct ?? 0}%`} tone="text-blue-600" />
        <Metric label="Shifts Today" value={stats.shifts_today ?? 0} />
        <Metric label="User Logins" value={Number(kpis.cross_module?.total_logins_today ?? 0)} tone="text-purple-600" />
      </div>
      <Link className="mt-6 inline-flex items-center gap-2 text-sm text-coin-700" href={safeRoute('admin.reports.index')}>
        <IconMapper name="BarChart3" size={16} /> Open Reports
      </Link>
    </Card>
  );
}
