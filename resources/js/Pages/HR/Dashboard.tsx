import { useState, useEffect } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import StatCard from '@/Components/ui/StatCard';
import ActionTile from '@/Components/ui/ActionTile';
import MiniStat from '@/Components/ui/MiniStat';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import DashboardNav from '@/Components/HR/DashboardNav';
import { QuickHolidayModal, type HolidayFormData } from '@/Components/HR/Modals/QuickHolidayModal';
import { QuickOffDayModal, type OffDayFormData } from '@/Components/HR/Modals/QuickOffDayModal';
import { QuickInterviewModal } from '@/Components/HR/Modals/QuickInterviewModal';
import { QuickChecklistAssignModal } from '@/Components/HR/Modals/QuickChecklistAssignModal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Types
// ===================================================================
interface HRPageProps extends PageProps {
  metrics?: {
    counts?: Record<string, number>;
    attendance?: {
      present_today?: number;
      late_today?: number;
      absent_today?: number;
      late_list?: Array<{
        id: number;
        guard: { name: string } | null;
        check_in_time: string | null;
      }>;
    };
    trend?: { net?: number[]; labels?: string[] };
    checklists?: { templates?: Array<{ id: number; name: string; type: string }> };
    window?: { param?: string };
  };
  upcoming_holidays?: Array<{ id: number; name: string; date: string }>;
  upcoming_off_days?: Array<{
    id: number;
    guard: { id: number; name: string; employee_id: string } | null;
    start_date: string;
  }>;
  guards?: Array<{ id: number; name: string; employee_id: string }>;
  applications_for_schedule?: Array<{
    id: number;
    candidate_name: string;
    status: string;
    job: { id: number; title: string } | null;
  }>;
}

// ===================================================================
// Sparkline inline chart component (pure SVG, no external dep)
// ===================================================================
function Sparkline({ data, color = 'text-red-500' }: { data: number[]; color?: string }) {
  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="h-16">
        <EmptyState
          title="No data"
          size="sm"
          contentClassName="px-0 py-0 flex h-16 flex-col items-center justify-center"
        />
      </div>
    );
  }
  const width = 320;
  const height = 64;
  const pad = 6;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((v, i) => {
      const x = pad + (i * (width - pad * 2)) / (data.length - 1);
      const y = height - pad - ((v - min) * (height - pad * 2)) / range;
      return `${x},${y}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-16 text-red-500 dark:text-red-400">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

// ===================================================================
// HR Dashboard
// ===================================================================
export default function HRDashboard() {
  const page = usePage<HRPageProps>();
  const { auth, metrics, upcoming_holidays = [], upcoming_off_days = [], guards = [] } = page.props;

  // Modal states
  const [openHoliday, setOpenHoliday] = useState(false);
  const [openOffDay, setOpenOffDay] = useState(false);
  const [openInterview, setOpenInterview] = useState(false);
  const [openAssignChecklist, setOpenAssignChecklist] = useState(false);

  const holidayForm = useForm<HolidayFormData>({
    name: '',
    date: '',
    is_recurring: false as boolean,
    type: 'company' as 'company' | 'public',
  });
  const offDayForm = useForm<OffDayFormData>({ guard_id: '', start_date: '', end_date: '', reason: '' });

  // Data extraction
  const counts = metrics?.counts || {};
  const attendance = metrics?.attendance || {};
  const trend = metrics?.trend || {};
  const trendNet: number[] = Array.isArray(trend.net) ? trend.net : [];
  const trendLabels: string[] = Array.isArray(trend.labels) ? trend.labels : [];
  const checklistTemplates = metrics?.checklists?.templates || [];
  const applicationsForSchedule = page.props.applications_for_schedule || [];

  const windowParam = metrics?.window?.param || '30d';

  // Time for hero
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <AuthenticatedLayout header="HR Dashboard" user={auth?.user}>
      <Head title="HR Dashboard" />
      <PageContainer>
        <PageHeader title={"HR Dashboard"} />

      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-red-900 via-red-800 to-red-900 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.03%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-white">HR Dashboard</h1>
              <p className="text-red-200 dark:text-gray-400 mt-1">
                Human resources overview • {formatTime(currentTime)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-sm font-medium border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse" />
                System Active
              </span>
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-red-200 dark:text-gray-400 text-sm">Total Guards</p>
              <p className="text-2xl font-bold text-white">{counts.total_guards || 0}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-red-200 dark:text-gray-400 text-sm">On Duty Now</p>
              <p className="text-2xl font-bold text-emerald-400">{counts.on_duty_now || 0}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-red-200 dark:text-gray-400 text-sm">New Hires</p>
              <p className="text-2xl font-bold text-blue-400">{counts.hires_window || 0}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20">
              <p className="text-red-200 dark:text-gray-400 text-sm">Present Today</p>
              <p className="text-2xl font-bold text-emerald-400">{attendance.present_today || 0}</p>
            </div>
          </div>
        </div>
      </div>

      <DashboardNav active="overview" />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6 animate-slideUp">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={<IconMapper name="Users" size={24} />}
              title="Total Guards"
              value={counts.total_guards || 0}
              subtitle="Active workforce"
              color="blue"
            />
            <StatCard
              icon={<IconMapper name="Activity" size={24} />}
              title="On Duty Now"
              value={counts.on_duty_now || 0}
              subtitle="Currently working"
              color="emerald"
            />
            <StatCard
              icon={<IconMapper name="UserPlus" size={24} />}
              title="New Hires"
              value={counts.hires_window || 0}
              subtitle={`Last ${windowParam}`}
              color="green"
            />
            <StatCard
              icon={<IconMapper name="UserMinus" size={24} />}
              title="Exits"
              value={counts.exits_window || 0}
              subtitle={`Last ${windowParam}`}
              color="rose"
            />
          </div>

          {/* Action Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <ActionTile
              icon={<IconMapper name="UserPlus" size={24} />}
              title="Quick Off Day"
              description="Register guard time off"
              onClick={() => setOpenOffDay(true)}
              color="bg-indigo-600"
            />
            <ActionTile
              icon={<IconMapper name="Calendar" size={24} />}
              title="Add Holiday"
              description="Company or public holiday"
              onClick={() => setOpenHoliday(true)}
              color="bg-red-600"
            />
            <ActionTile
              icon={<IconMapper name="Video" size={24} />}
              title="Schedule Interview"
              description="Book candidate interview"
              onClick={() => setOpenInterview(true)}
              color="bg-rose-600"
            />
            <ActionTile
              icon={<IconMapper name="ClipboardCheck" size={24} />}
              title="Assign Checklist"
              description="On/offboarding task"
              onClick={() => setOpenAssignChecklist(true)}
              color="bg-emerald-600"
            />
          </div>

          {/* Attendance & Headcount */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Attendance Today</h3>
              <div className="grid grid-cols-3 gap-3 mb-4">
                <MiniStat label="Present" value={attendance.present_today || 0} />
                <MiniStat label="Late" value={attendance.late_today || 0} />
                <MiniStat label="Absent" value={attendance.absent_today || 0} />
              </div>
              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {Array.isArray(attendance.late_list) && attendance.late_list.length === 0 ? (
                  <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                    No late check-ins today
                  </div>
                ) : (
                  (attendance.late_list || []).slice(0, 3).map((a) => (
                    <div key={a.id} className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-amber-500" />
                        <span className="text-sm text-gray-900 dark:text-gray-100">{a.guard?.name || 'Guard'}</span>
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{a.check_in_time}</span>
                    </div>
                  ))
                )}
              </div>
            </Card>

            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Headcount Trend</h3>
              <Sparkline data={trendNet} />
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                {trendLabels.slice(-6).map((l, i) => (
                  <span key={`${l}-${i}`}>{l}</span>
                ))}
              </div>
            </Card>
          </div>

          {/* Upcoming Items */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Upcoming Off Days (7 days)</h3>
                <Link
                  href={safeRoute('hr.leaves')}
                  className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {(upcoming_off_days || []).length === 0 && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No upcoming off days</div>
                )}
                {(upcoming_off_days || []).slice(0, 5).map((o) => (
                  <div key={o.id} className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-indigo-500" />
                      <span className="text-sm text-gray-900 dark:text-gray-100">{o.guard?.name || 'Guard'}</span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{o.start_date}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                Upcoming Holidays (30 days)
              </h3>
              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {(upcoming_holidays || []).length === 0 && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No upcoming holidays</div>
                )}
                {(upcoming_holidays || []).slice(0, 5).map((h, i) => (
                  <div key={`${h.id}-${i}`} className="py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      <span className="text-sm text-gray-900 dark:text-gray-100">{h.name}</span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{h.date}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Modals */}
      <QuickHolidayModal open={openHoliday} onClose={() => setOpenHoliday(false)} form={holidayForm} />
      <QuickOffDayModal
        open={openOffDay}
        onClose={() => setOpenOffDay(false)}
        form={offDayForm}
        guards={guards || []}
      />
      <QuickInterviewModal
        open={openInterview}
        onClose={() => setOpenInterview(false)}
        applications={applicationsForSchedule}
      />
      <QuickChecklistAssignModal
        open={openAssignChecklist}
        onClose={() => setOpenAssignChecklist(false)}
        guards={guards || []}
        templates={checklistTemplates}
      />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
