import React, { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import EmptyState from '@/Components/ui/empty-state';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import TrainingPageHeader from '@/Components/Training/TrainingPageHeader';
import { safeRoute } from '@/utils/route';
import type { User } from '@/types';

type Stats = {
  total: number;
  in_training: number;
  pending_review: number;
  approved: number;
  rejected: number;
  rapid_response: number;
  pending_assignment: number;
  active_regimens: number;
  active_crash_courses: number;
  active_refreshers: number;
  attendance_this_month: number;
  attendance_rate_this_month: number;
};

type MyPrimaryTrainee = {
  id: number;
  name: string;
  status: string;
  training_track: 'standard' | 'rapid_response';
  training_days: number;
  training_start_date?: string | null;
  training_end_date?: string | null;
};

type RecentActivity = {
  id: number;
  name: string;
  status: string;
  training_track: string;
  updated_at: string;
};

type PageProps = {
  auth: { user: User };
  stats: Stats;
  myPrimaryTrainees: MyPrimaryTrainee[];
  recentActivity: RecentActivity[];
};

function badgeForStatus(status: string) {
  const styles: Record<string, string> = {
    approved: 'bg-coin-50 text-coin-800 dark:bg-coin-900/40 dark:text-coin-200',
    rejected: 'bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200',
    pending_review: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200',
    in_training: 'bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200',
    pending_assignment: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200',
  };
  return styles[status] ?? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200';
}

function formatStatus(status: string) {
  return status.replaceAll('_', ' ');
}

function timeAgo(dateString: string) {
  const timestamp = new Date(dateString).getTime();
  if (!Number.isFinite(timestamp)) return 'Recently';

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : new Date(timestamp).toLocaleDateString();
}

export default function TrainingDashboard() {
  const { auth, stats, myPrimaryTrainees, recentActivity } = usePage<PageProps>().props;
  const [scannerOpen, setScannerOpen] = useState(false);

  const safeStats = useMemo(
    () => ({
      total: stats?.total ?? 0,
      in_training: stats?.in_training ?? 0,
      pending_review: stats?.pending_review ?? 0,
      approved: stats?.approved ?? 0,
      rejected: stats?.rejected ?? 0,
      rapid_response: stats?.rapid_response ?? 0,
      pending_assignment: stats?.pending_assignment ?? 0,
      active_regimens: stats?.active_regimens ?? 0,
      active_crash_courses: stats?.active_crash_courses ?? 0,
      active_refreshers: stats?.active_refreshers ?? 0,
      attendance_this_month: stats?.attendance_this_month ?? 0,
      attendance_rate_this_month: stats?.attendance_rate_this_month ?? 0,
    }),
    [stats],
  );
  const trainees = myPrimaryTrainees ?? [];
  const activity = recentActivity ?? [];
  const attentionCount = safeStats.pending_review + safeStats.pending_assignment;

  return (
    <AuthenticatedLayout header="Training Dashboard" user={auth.user}>
      <Head title="Training Dashboard" />
      <PageContainer>
        <TrainingPageHeader
          title="Training dashboard"
          description="A clear view of trainee progress and the next actions for your team."
          actions={
            <Button onClick={() => setScannerOpen(true)} className="bg-coin-700 hover:bg-coin-800">
              <IconMapper name="ScanLine" size={16} className="mr-2" />
              Scan QR
            </Button>
          }
        />
        <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

        <StatGrid columns={4}>
          {[
            {
              label: 'Total trainees',
              value: safeStats.total,
              detail: `${safeStats.rapid_response} rapid response`,
              icon: 'Users',
              tone: 'text-gray-700 dark:text-gray-200',
            },
            {
              label: 'In training',
              value: safeStats.in_training,
              detail: `${safeStats.pending_assignment} awaiting trainer`,
              icon: 'Activity',
              tone: 'text-sky-700 dark:text-sky-300',
            },
            {
              label: 'Pending review',
              value: safeStats.pending_review,
              detail: 'Ready for assessment',
              icon: 'ClipboardCheck',
              tone: 'text-indigo-700 dark:text-indigo-300',
            },
            {
              label: 'Approved',
              value: safeStats.approved,
              detail: `${safeStats.rejected} rejected`,
              icon: 'CheckCircle',
              tone: 'text-coin-700 dark:text-coin-300',
            },
          ].map((stat) => (
            <Card key={stat.label} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{stat.detail}</p>
                </div>
                <div className={`rounded-xl bg-gray-50 p-3 dark:bg-gray-800 ${stat.tone}`}>
                  <IconMapper name={stat.icon} size={20} />
                </div>
              </div>
            </Card>
          ))}
        </StatGrid>

        <StatGrid columns={4} aria-label="Program and attendance statistics">
          {[
            { label: 'Active regimens', value: safeStats.active_regimens, detail: 'Core training plans', icon: 'ClipboardList' },
            { label: 'Crash courses', value: safeStats.active_crash_courses, detail: 'Active short courses', icon: 'Zap' },
            { label: 'Refresher programs', value: safeStats.active_refreshers, detail: 'Active refresher courses', icon: 'RefreshCw' },
            {
              label: 'Attendance this month',
              value: `${safeStats.attendance_rate_this_month}%`,
              detail: `${safeStats.attendance_this_month} attendance records`,
              icon: 'CalendarCheck',
            },
          ].map((stat) => (
            <Card key={stat.label} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-gray-950 dark:text-white">{stat.value}</p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{stat.detail}</p>
                </div>
                <div className="rounded-xl bg-coin-50 p-3 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
                  <IconMapper name={stat.icon} size={20} />
                </div>
              </div>
            </Card>
          ))}
        </StatGrid>

        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-950 dark:text-white">Needs attention</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Review candidates and assign trainees waiting for a trainer.
              </p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {attentionCount} awaiting action
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              href={safeRoute('training.trainees.index', { status: 'pending_review' })}
              className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-gray-800 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/20"
            >
              <span className="flex items-center gap-3">
                <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                  <IconMapper name="ClipboardCheck" size={18} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Pending review</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Trainees ready for assessment</span>
                </span>
              </span>
              <span className="text-lg font-semibold text-indigo-700 dark:text-indigo-300">{safeStats.pending_review}</span>
            </Link>
            <Link
              href={safeRoute('training.trainees.index', { status: 'pending_assignment' })}
              className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4 transition hover:border-amber-300 hover:bg-amber-50/50 dark:border-gray-800 dark:hover:border-amber-800 dark:hover:bg-amber-950/20"
            >
              <span className="flex items-center gap-3">
                <span className="rounded-lg bg-amber-50 p-2 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                  <IconMapper name="UserPlus" size={18} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100">Needs a trainer</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">Assign a primary trainer</span>
                </span>
              </span>
              <span className="text-lg font-semibold text-amber-700 dark:text-amber-300">
                {safeStats.pending_assignment}
              </span>
            </Link>
          </div>
        </Card>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.8fr)]">
          <Card className="min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-5 dark:border-gray-800">
              <div>
                <h2 className="font-semibold text-gray-950 dark:text-white">My primary trainees</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {trainees.length} trainee{trainees.length === 1 ? '' : 's'} assigned to you
                </p>
              </div>
              <Link
                href={safeRoute('training.trainees.index')}
                className="shrink-0 text-sm font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300"
              >
                View all
              </Link>
            </div>
            {trainees.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  title="No primary trainees yet"
                  description="Trainees assigned to you will appear here."
                  icon={<IconMapper name="Users" size={24} />}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-3 font-medium">Trainee</th>
                      <th className="px-5 py-3 font-medium">Track</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 text-right font-medium">Days</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {trainees.slice(0, 6).map((trainee) => (
                      <tr key={trainee.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                        <td className="px-5 py-3.5">
                          <span className="font-medium text-gray-900 dark:text-gray-100">{trainee.name}</span>
                        </td>
                        <td className="px-5 py-3.5 text-gray-600 dark:text-gray-300">
                          {trainee.training_track === 'rapid_response' ? 'Rapid response' : 'Standard'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${badgeForStatus(trainee.status)}`}>
                            {formatStatus(trainee.status)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {trainee.training_days}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="min-w-0">
            <div className="border-b border-gray-100 px-4 py-4 dark:border-gray-800">
              <h2 className="font-semibold text-gray-950 dark:text-white">Recent activity</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Latest trainee updates</p>
            </div>
            {activity.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">No recent activity</p>
            ) : (
              <ul className="divide-y divide-gray-100 px-4 dark:divide-gray-800">
                {activity.slice(0, 5).map((item) => (
                  <li key={item.id} className="flex items-start gap-3 py-3">
                    <IconMapper name="CircleDot" size={16} className="mt-0.5 shrink-0 text-coin-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{item.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${badgeForStatus(item.status)}`}>
                          {formatStatus(item.status)}
                        </span>
                        <span className="text-xs text-gray-400">{timeAgo(item.updated_at)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'Manage trainees', route: 'training.trainees.index', icon: 'Users' },
            { title: 'Take attendance', route: 'training.attendance.index', icon: 'CalendarCheck' },
            { title: 'Training programs', route: 'training.regimens.index', icon: 'ClipboardList' },
            { title: 'Manage refreshers', route: 'training.refreshers.index', icon: 'RefreshCw' },
          ].map((action) => (
            <Link
              key={action.route}
              href={safeRoute(action.route)}
              className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 text-sm font-medium text-gray-800 shadow-sm transition hover:border-coin-300 hover:bg-coin-50/50 dark:border-gray-800 dark:bg-gray-900/80 dark:text-gray-100 dark:hover:border-coin-800 dark:hover:bg-coin-900/20"
            >
              <span className="rounded-lg bg-gray-50 p-2 text-coin-700 dark:bg-gray-800 dark:text-coin-300">
                <IconMapper name={action.icon} size={18} />
              </span>
              {action.title}
              <IconMapper name="ArrowRight" size={16} className="ml-auto text-gray-400" />
            </Link>
          ))}
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
