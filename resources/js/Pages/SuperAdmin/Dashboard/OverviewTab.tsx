import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import StatCard from '@/Components/ui/StatCard';
import ActionTile from '@/Components/ui/ActionTile';
import AnimatedCounter from '@/Components/ui/AnimatedCounter';
import RequisitionSummary from '@/Components/Requisitions/RequisitionSummary';
import type { Counters } from '@/Hooks/useCounters';

interface DashboardQuickAction {
  route: string;
  icon: React.ReactNode;
  color: string;
  title: string;
  description: string;
}

interface OverviewTabProps {
  systemStats: {
    total_users: number;
    active_users: number;
    total_guards: number;
    active_guards: number;
    total_clients: number;
    total_attendance_records: number;
  };
  opsAnalytics?: {
    date?: string;
    downs_open?: number;
    downs_escalated?: number;
    attendance_checked_in_today?: number;
    deployments_today?: number;
  };
  counters: Counters;
  canSeePendingAdmin?: boolean;
  canSeeFinanceApprovals?: boolean;
  quickActions: DashboardQuickAction[];
  safeRoute: (name: string) => string | null;
}

export default function OverviewTab({
  systemStats,
  opsAnalytics,
  counters,
  canSeePendingAdmin,
  canSeeFinanceApprovals,
  quickActions,
  safeRoute,
}: OverviewTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<IconMapper name="Users" size={20} />}
          title="Total Users"
          value={systemStats.total_users}
          subtitle={`${systemStats.active_users} active`}
          color="blue"
          onClick={undefined}
        />
        <StatCard
          icon={<IconMapper name="ShieldCheck" size={20} />}
          title="Guards"
          value={systemStats.total_guards}
          subtitle={`${systemStats.active_guards} on duty`}
          color="red"
          onClick={undefined}
        />
        <StatCard
          icon={<IconMapper name="Building2" size={20} />}
          title="Clients"
          value={systemStats.total_clients}
          subtitle="Active accounts"
          color="green"
          onClick={undefined}
        />
        <StatCard
          icon={<IconMapper name="ClipboardCheck" size={20} />}
          title="Attendance"
          value={systemStats.total_attendance_records}
          subtitle="Total records"
          color="amber"
          onClick={undefined}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">Operations Today</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {opsAnalytics?.date || new Date().toLocaleDateString()}
              </p>
            </div>
            <Link
              href={safeRoute('control-room.dashboard') || '#'}
              className="text-sm text-red-600 dark:text-red-400 hover:underline"
            >
              Control Room →
            </Link>
          </div>
          <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
              <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                {counters.downs_open || opsAnalytics?.downs_open || 0}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Open Downs</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20">
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {counters.downs_escalated || opsAnalytics?.downs_escalated || 0}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Escalated</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-blue-50 dark:bg-blue-950/20">
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {counters.attendance_checked_in_today || opsAnalytics?.attendance_checked_in_today || 0}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Checked In</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/20">
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {counters.deployments_today || opsAnalytics?.deployments_today || 0}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Deployments</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            {quickActions.slice(0, 4).map((action) => {
              const href = safeRoute(action.route);
              if (!href) return null;
              return (
                <Link
                  key={action.route}
                  href={href}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition group"
                >
                  <div className={`${action.color} p-2 rounded-lg text-white`}>{action.icon}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{action.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{action.description}</p>
                  </div>
                  <IconMapper
                    name="ChevronRight"
                    size={16}
                    className="text-gray-400 group-hover:text-red-500 transition"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: 'My Requisitions', value: counters.requisitions_my_open || 0, icon: 'ClipboardList' as const },
          { label: 'Needs Revision', value: counters.requisitions_needs_revision || 0, icon: 'AlertCircle' as const },
          ...(canSeePendingAdmin
            ? [{ label: 'Pending Admin', value: counters.requisitions_pending_admin || 0, icon: 'Clock' as const }]
            : []),
          ...(canSeeFinanceApprovals
            ? [
                {
                  label: 'Finance Approvals',
                  value: counters.finance_approvals_pending || 0,
                  icon: 'CheckCircle' as const,
                },
              ]
            : []),
          { label: 'Tickets Open', value: counters.control_tickets_open || 0, icon: 'Ticket' as const },
          { label: 'Incidents', value: counters.control_incidents_open || 0, icon: 'AlertTriangle' as const },
        ].map((kpi, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-md transition"
          >
            <div className="flex items-center justify-between mb-2">
              <IconMapper name={kpi.icon} size={18} />
              {kpi.value > 0 && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              <AnimatedCounter value={kpi.value} />
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{kpi.label}</p>
          </div>
        ))}
      </div>

      <RequisitionSummary />

      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Management Tools</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const href = safeRoute(action.route);
            if (!href) return null;
            return (
              <ActionTile
                key={action.route}
                icon={action.icon}
                title={action.title}
                description={action.description}
                href={href}
                color={action.color}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
