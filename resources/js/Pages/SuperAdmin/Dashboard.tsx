import { safeRoute as resolveRoute, type RouteParams } from '@/utils/route';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import useCounters from '@/Hooks/useCounters';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHero } from '@/Components/ui/page-hero';
import { Button } from '@/Components/ui/button';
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
        route: 'admin.users.index',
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
        <PageHero
          eyebrow="SUPER ADMIN"
          title="Command Center"
          description="Complete system oversight and management."
          icon={<IconMapper name="Crown" size={22} />}
          actions={
            <>
              <div className="rounded-md bg-white/10 px-4 py-2">
                <p className="text-xs text-coin-100">System Time</p>
                <p className="font-mono text-lg font-semibold">
                  {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-md bg-white/10 px-4 py-2">
                <div className={`h-3 w-3 rounded-full animate-pulse ${isHealthy ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <div>
                  <p className="text-xs text-coin-100">Status</p>
                  <p className="text-sm font-semibold">{isHealthy ? 'Operational' : 'Degraded'}</p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => setScannerOpen(true)}
                className="border-white/30 text-white hover:bg-white/10 dark:border-white/30 dark:text-white dark:hover:bg-white/10"
              >
                <IconMapper name="ScanLine" size={18} className="mr-2" />
                Scan QR
              </Button>
            </>
          }
        />
        <nav className="flex flex-wrap gap-2" aria-label="Quick module access">
          {launchpadItems.map((item) => {
            const href = safeRoute(item.routeName);
            if (!href) return null;
            const badgeCount = Number(item.badge || 0);

            return (
              <Link
                key={item.routeName}
                href={href}
                className="flex items-center gap-2 whitespace-nowrap rounded-md border border-gray-200 bg-white px-3 py-2 text-gray-700 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                <span className={`h-2 w-2 rounded-full ${item.color}`} />
                <span className="text-sm">{item.name}</span>
                {badgeCount > 0 && (
                  <span className="rounded-full bg-coin-700 px-1.5 py-0.5 text-xs text-white">{badgeCount}</span>
                )}
              </Link>
            );
          })}
        </nav>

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
      </PageContainer>
      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />
    </AuthenticatedLayout>
  );
};

export default Dashboard;
