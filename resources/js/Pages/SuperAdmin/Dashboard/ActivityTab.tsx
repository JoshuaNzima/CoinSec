import React from 'react';
import { Link } from '@inertiajs/react';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';

interface ActivityTabProps {
  userActivity: Array<{ name: string; role: string; last_active: string }>;
  auditTrail: Array<{ user: string; action: string; time: string; ip: string }>;
  recentLogs: Array<{ message: string; time: string }>;
  safeRoute: (name: string) => string | null;
}

function TimelineItem({
  icon,
  iconColor,
  title,
  subtitle,
  time,
  isLast,
}: {
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  subtitle: string;
  time: string;
  isLast?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className={`p-2 rounded-full ${iconColor} text-white shadow-md`}>{icon}</div>
        {!isLast && <div className="w-px flex-1 bg-gray-200 dark:bg-gray-700 my-2" />}
      </div>
      <div className="flex-1 pb-6">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{time}</p>
      </div>
    </div>
  );
}

export default function ActivityTab({ userActivity, auditTrail, recentLogs, safeRoute }: ActivityTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-6">Recent User Activity</h3>
          {userActivity.length === 0 ? (
            <EmptyState title="No recent activity" description="User activity will appear here." size="sm" />
          ) : (
            <div>
              {userActivity.map((activity, index) => (
                <TimelineItem
                  key={index}
                  icon={<IconMapper name="User" size={14} />}
                  iconColor="bg-blue-500"
                  title={activity.name}
                  subtitle={activity.role}
                  time={activity.last_active}
                  isLast={index === userActivity.length - 1}
                />
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-6">Audit Trail</h3>
          {auditTrail.length === 0 ? (
            <EmptyState title="No audit events" description="Audit events will appear here." size="sm" />
          ) : (
            <div>
              {auditTrail.map((audit, index) => (
                <TimelineItem
                  key={index}
                  icon={<IconMapper name="Search" size={14} />}
                  iconColor="bg-purple-500"
                  title={audit.action}
                  subtitle={`${audit.user} • ${audit.ip}`}
                  time={audit.time}
                  isLast={index === auditTrail.length - 1}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">System Logs</h3>
          <Link
            href={safeRoute('superadmin.logs') || '#'}
            className="text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            View All →
          </Link>
        </div>
        <div className="p-6">
          {recentLogs.length === 0 ? (
            <EmptyState title="No logs available" description="System logs will appear here." size="sm" />
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {recentLogs.map((log, index) => (
                <div key={index} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-xs font-mono">
                  <p className="text-gray-600 dark:text-gray-400 truncate">{log.message}</p>
                  <p className="text-gray-400 dark:text-gray-500 mt-1">{log.time}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
