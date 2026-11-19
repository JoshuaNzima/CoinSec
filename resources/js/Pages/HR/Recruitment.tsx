import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import MiniStat from '@/Components/ui/MiniStat';
import StatCard from '@/Components/ui/StatCard';
import DashboardNav from '@/Components/HR/DashboardNav';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface RecruitmentMetrics {
  jobs: {
    open: number;
    recent: Array<{
      id: number;
      title: string;
      status: string;
      posted_at: string | null;
    }>;
  };
  recruitment: {
    applicants: Record<'applied' | 'screening' | 'interview' | 'offered' | 'hired' | 'rejected', number>;
    upcoming_interviews: Array<{
      id: number;
      scheduled_at: string | null;
      mode: string | null;
      candidate: { name: string; status: string; job: { id: number; title: string } | null } | null;
    }>;
  };
  window: { param: string };
}

interface RecruitmentPageProps extends PageProps {
  metrics: RecruitmentMetrics;
  upcoming_birthdays: Array<{ id: number; name: string; date: string }>;
}

const PIPELINE_STAGES = [
  ['applied', 'Applied'],
  ['screening', 'Screening'],
  ['interview', 'Interview'],
  ['offered', 'Offered'],
  ['hired', 'Hired'],
  ['rejected', 'Rejected'],
] as const;

const formatDisplayValue = (value: string | null | undefined, fallback: string) => value?.trim() || fallback;

export default function Recruitment() {
  const { auth, metrics, upcoming_birthdays: birthdays } = usePage<RecruitmentPageProps>().props;
  const { jobs, recruitment, window: dateWindow } = metrics;
  const windowLabel = dateWindow.param === '7d' ? '7 days' : dateWindow.param === '30d' ? '30 days' : dateWindow.param;

  return (
    <AuthenticatedLayout header="HR Recruitment" user={auth?.user}>
      <Head title="HR Recruitment" />
      <PageContainer>
        <PageHeader title={"HR Recruitment"} />
      <DashboardNav active="recruitment" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Recruitment</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Hiring pipeline, interviews, and upcoming birthdays
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            icon={<IconMapper name="Megaphone" size={24} />}
            title="Open Positions"
            value={jobs.open}
            subtitle="Published job posts"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="Users" size={24} />}
            title="Applicants"
            value={recruitment.applicants.applied}
            subtitle={`Last ${windowLabel}`}
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle" size={24} />}
            title="Hired"
            value={recruitment.applicants.hired}
            subtitle={`Last ${windowLabel}`}
            color="green"
          />
        </div>

        <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Recruitment Pipeline</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {PIPELINE_STAGES.map(([key, label]) => (
              <MiniStat key={key} label={label} value={recruitment.applicants[key]} />
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Job Posts</h2>
              <Link
                href={safeRoute('hr.jobs.index')}
                  className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {jobs.recent.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No job posts</div>
              )}
              {jobs.recent.slice(0, 5).map((job) => (
                <div key={job.id} className="py-2 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{job.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDisplayValue(job.posted_at, 'Date pending')}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-xs ${job.status === 'published' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100' : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100'}`}
                  >
                    {job.status}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              Upcoming Interviews (7 days)
            </h2>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {recruitment.upcoming_interviews.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No interviews scheduled</div>
              )}
              {recruitment.upcoming_interviews.slice(0, 5).map((interview) => (
                <div key={interview.id} className="py-2">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {formatDisplayValue(interview.candidate?.name, 'Candidate')}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatDisplayValue(interview.scheduled_at, 'Schedule TBD')}
                    {' • '}
                    {formatDisplayValue(interview.mode, 'Mode TBD')}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Upcoming Birthdays (30 days)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {birthdays.length === 0 && (
              <div className="text-sm text-gray-500 dark:text-gray-400 col-span-full text-center py-4">
                No upcoming birthdays
              </div>
            )}
            {birthdays.slice(0, 8).map((birthday) => (
              <div key={birthday.id} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                <div className="w-8 h-8 rounded-full bg-fuchsia-100 dark:bg-fuchsia-900/30 flex items-center justify-center">
                  <IconMapper name="Gift" size={16} className="text-fuchsia-600 dark:text-fuchsia-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{birthday.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{birthday.date}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
