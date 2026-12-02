import { safeRoute as resolveRoute, type RouteParams } from '@/utils/route';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import useCounters from '@/Hooks/useCounters';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import ActivityTab from './Dashboard/ActivityTab';
import OverviewTab from './Dashboard/OverviewTab';
import SystemTab from './Dashboard/SystemTab';

// Type Definitions
interface Auth {
  user: {
    id: number;
    name: string;
    email: string;
    roles?: string[];
  };
}

interface SystemStats {
  total_users: number;
  active_users: number;
  total_guards: number;
  active_guards: number;
  total_clients: number;
  total_attendance_records: number;
  database_size: string;
  cache_size: string;
}

interface Module {
  id: number;
  display_name: string;
  version: string;
  is_active: boolean;
  is_core: boolean;
  description: string;
  icon: string;
  category: string;
  route: string;
  order: number;
}

interface SystemHealth {
  php_version: string;
  laravel_version: string;
  database: string;
  cache: string;
  storage_free: string;
  memory_usage: string;
  uptime: string;
}

interface Log {
  message: string;
  time: string;
}

interface UserActivity {
  name: string;
  role: string;
  last_active: string;
}

interface DatabaseInfo {
  tables: number;
  records: number;
}

interface AuditTrail {
  user: string;
  action: string;
  time: string;
  ip: string;
}

interface AdminAction {
  route: string;
  icon: React.ReactNode;
  color: string;
  title: string;
  description: string;
}

interface SuperAdminDashboardProps {
  auth: Auth;
  systemStats: SystemStats;
  ops_analytics?: {
    date?: string;
    downs_open?: number;
    downs_escalated?: number;
    downs_guard_absent_open?: number;
    downs_resolved_today?: number;
    attendance_absent_today?: number;
    attendance_covered_today?: number;
    attendance_checked_in_today?: number;
    deployments_today?: number;
  };
  modules: Module[];
  systemHealth: SystemHealth;
  recentLogs: Log[];
  userActivity: UserActivity[];
  databaseInfo: DatabaseInfo;
  auditTrail: AuditTrail[];
  adminActions: AdminAction[];
  isSuperAdmin: boolean;
  isMaintenance?: boolean;
  canSeePendingAdmin?: boolean;
  canSeeFinanceApprovals?: boolean;
}

// Main Dashboard Component
const Dashboard: React.FC<SuperAdminDashboardProps> = ({
  auth,
  systemStats,
  ops_analytics,
  modules,
  systemHealth,
  recentLogs,
  userActivity,
  databaseInfo,
  auditTrail,
  isSuperAdmin,
  isMaintenance,
  canSeePendingAdmin,
  canSeeFinanceApprovals,
}) => {
  // Sidebar badges plus the requisition and attendance counters this page renders.
  const { counters } = useCounters(undefined, ['sidebar', 'requisitions', 'attendance'] as const);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'system' | 'activity'>('overview');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const isHealthy = systemHealth.database === 'Connected' && systemHealth.cache === 'Working';

  const safeRoute = useCallback((name: string, params?: RouteParams) => {
    try {
      const url = resolveRoute(name, params);
      return url === '#' ? null : url;
    } catch {
      return null;
    }
  }, []);

  // Dashboard launchpad items
  const launchpadItems = useMemo(
    () => [
      {
        name: 'Admin',
        routeName: 'admin.dashboard',
        icon: 'LayoutDashboard',
        color: 'bg-blue-600',
        badge: counters?.requisitions_pending_admin,
      },
      {
        name: 'Control Room',
        routeName: 'control-room.dashboard',
        icon: 'Monitor',
        color: 'bg-red-600',
        badge: counters?.control_downs_active,
      },
      {
        name: 'Finance',
        routeName: 'finance.dashboard',
        icon: 'Wallet',
        color: 'bg-emerald-600',
        badge: counters?.finance_approvals_pending,
      },
      { name: 'HR', routeName: 'hr.dashboard', icon: 'Users2', color: 'bg-purple-600' },
      { name: 'Training', routeName: 'training.dashboard', icon: 'GraduationCap', color: 'bg-orange-600' },
      { name: 'Assets', routeName: 'assets.index', icon: 'Boxes', color: 'bg-amber-600' },
      { name: 'K9 Unit', routeName: 'admin.business-dev.k9.dashboard', icon: 'Shield', color: 'bg-teal-600' },
      { name: 'Front Office', routeName: 'front-office.dashboard', icon: 'Building2', color: 'bg-cyan-600' },
      { name: 'Zone Commander', routeName: 'zone-commander.dashboard', icon: 'MapPin', color: 'bg-lime-600' },
      { name: 'Supervisor', routeName: 'supervisor.dashboard', icon: 'UserCheck', color: 'bg-violet-600' },
      { name: 'Client', routeName: 'client.dashboard', icon: 'Building', color: 'bg-rose-600' },
      { name: 'Reports', routeName: 'superadmin.reports.index', icon: 'BarChart3', color: 'bg-indigo-600' },
      {
        name: 'Messages',
        routeName: 'messages.conversations.index',
        icon: 'MessageSquareText',
        color: 'bg-pink-600',
        badge: counters?.notifications_unread,
      },
    ],
    [counters],
  );

  // Quick actions
  const quickActions = useMemo(
    () => [
      {
        title: 'User Management',
        description: 'Manage system users & roles',
        route: 'superadmin.users',
        icon: <IconMapper name="Users" size={20} />,
        color: 'bg-blue-600',
      },
      {
        title: 'Guard Management',
        description: 'Manage security guards',
        route: 'superadmin.guards',
        icon: <IconMapper name="ShieldCheck" size={20} />,
        color: 'bg-red-600',
      },
      {
        title: 'System Settings',
        description: 'Configure core settings',
        route: 'superadmin.settings',
        icon: <IconMapper name="Settings" size={20} />,
        color: 'bg-gray-600',
      },
      {
        title: 'Security Center',
        description: 'Auth, sessions & tokens',
        route: 'superadmin.security',
        icon: <IconMapper name="Shield" size={20} />,
        color: 'bg-amber-600',
      },
      {
        title: 'Database Backup',
        description: 'Backup & restore data',
        route: 'superadmin.backup',
        icon: <IconMapper name="Database" size={20} />,
        color: 'bg-emerald-600',
      },
      {
        title: 'System Logs',
        description: 'View application logs',
        route: 'superadmin.logs',
        icon: <IconMapper name="FileText" size={20} />,
        color: 'bg-amber-600',
      },
      {
        title: 'Module Control',
        description: 'Enable/disable modules',
        route: 'superadmin.modules',
        icon: <IconMapper name="Puzzle" size={20} />,
        color: 'bg-purple-600',
      },
    ],
    [],
  );

  return (
    <AuthenticatedLayout header="Super Admin Dashboard" user={auth.user}>
      <Head title="Super Admin Dashboard" />
      <PageContainer>
        <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <SuperAdminPageHeader
            title="System Overview"
            description="Central oversight for operational health, activity and administration."
            iconName="Gauge"
            eyebrow="SUPER ADMIN"
          />
          {/* Hero Header */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 text-white shadow-2xl">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />

            <div className="relative p-6 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                    <IconMapper name="Crown" size={32} />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold">Command Center</h1>
                    <p className="text-red-100 mt-1">Complete system oversight & management</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  {/* Live Clock */}
                  <div className="px-4 py-2 bg-white/10 rounded-lg backdrop-blur-sm">
                    <p className="text-xs text-red-200">System Time</p>
                    <p className="text-lg font-mono font-semibold">
                      {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </p>
                  </div>

                  {/* System Status */}
                  <div className="flex items-center gap-3 px-4 py-2 bg-white/10 rounded-lg backdrop-blur-sm">
                    <div
                      className={`w-3 h-3 rounded-full animate-pulse ${isHealthy ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    />
                    <div>
                      <p className="text-xs text-red-200">Status</p>
                      <p className="text-sm font-semibold">{isHealthy ? 'Operational' : 'Degraded'}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => setScannerOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg backdrop-blur-sm transition"
                  >
                    <IconMapper name="ScanLine" size={18} />
                    <span className="hidden sm:inline">Scan QR</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Module Access Bar */}
            <div className="relative border-t border-white/10 bg-black/10 backdrop-blur-sm">
              <div className="px-4 sm:px-8 py-3 flex gap-2 overflow-x-auto">
                {launchpadItems.map((item) => {
                  const href = safeRoute(item.routeName);
                  if (!href) return null;
                  const badgeCount = Number(item.badge || 0);

                  return (
                    <Link
                      key={item.routeName}
                      href={href}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition whitespace-nowrap group"
                    >
                      <span className={`w-2 h-2 rounded-full ${item.color}`} />
                      <span className="text-sm">{item.name}</span>
                      {badgeCount > 0 && (
                        <span className="px-1.5 py-0.5 text-xs bg-red-500 rounded-full">{badgeCount}</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
            {[
              { id: 'overview' as const, label: 'Overview', icon: 'LayoutGrid' },
              { id: 'system' as const, label: 'System Health', icon: 'Activity' },
              { id: 'activity' as const, label: 'Activity', icon: 'History' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-gray-700 text-red-600 dark:text-red-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <IconMapper name={tab.icon} size={16} />
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <OverviewTab
              systemStats={systemStats}
              opsAnalytics={ops_analytics}
              counters={counters}
              canSeePendingAdmin={canSeePendingAdmin}
              canSeeFinanceApprovals={canSeeFinanceApprovals}
              quickActions={quickActions}
              safeRoute={(name) => safeRoute(name)}
            />
          )}

          {activeTab === 'system' && (
            <SystemTab
              systemStats={systemStats}
              systemHealth={systemHealth}
              databaseInfo={databaseInfo}
              modules={modules}
              isSuperAdmin={isSuperAdmin}
              isMaintenance={isMaintenance}
              safeRoute={(name) => safeRoute(name)}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityTab
              userActivity={userActivity}
              auditTrail={auditTrail}
              recentLogs={recentLogs}
              safeRoute={(name) => safeRoute(name)}
            />
          )}
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
};

export default Dashboard;
