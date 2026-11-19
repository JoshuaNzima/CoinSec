import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import StatCard from '@/Components/ui/StatCard';
import DashboardNav from '@/Components/HR/DashboardNav';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface CompliancePageProps extends PageProps {
  metrics: {
    infractions: {
      trend: { counts: number[] };
      top_guards: Array<{ guard: { name: string } | null; count: number }>;
      followups: Array<{
        id: number;
        type: string;
        severity: string;
        incident_date: string | null;
        guard: { name: string } | null;
      }>;
    };
    window: { trend: string };
  };
  compliance: {
    missing: {
      phone: number;
      date_of_birth: number;
      id_number: number;
      hire_date: number;
      emergency_contact: number;
    };
    incomplete_profiles: Array<{
      id: number;
      name: string;
      employee_id: string | null;
      missing: string[];
    }>;
  };
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length === 0) {
    return <div className="h-16 flex items-center justify-center text-sm text-gray-500">No data</div>;
  }

  const width = 320;
  const height = 64;
  const pad = 6;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((value, index) => {
      const x = pad + (index * (width - pad * 2)) / (data.length - 1);
      const y = height - pad - ((value - min) * (height - pad * 2)) / range;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-16 text-rose-500 dark:text-rose-400">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default function Compliance() {
  const { auth, metrics, compliance } = usePage<CompliancePageProps>().props;
  const { infractions, window: dateWindow } = metrics;
  const missing = compliance.missing;

  return (
    <AuthenticatedLayout header="HR Compliance" user={auth?.user}>
      <Head title="HR Compliance" />
      <PageContainer>
        <PageHeader title={"HR Compliance"} />
      <DashboardNav active="compliance" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Compliance</h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard
            icon={<IconMapper name="Phone" size={20} />}
            title="Missing Phone"
            value={missing.phone}
            subtitle="Incomplete"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Calendar" size={20} />}
            title="Missing DoB"
            value={missing.date_of_birth}
            subtitle="Incomplete"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="CreditCard" size={20} />}
            title="Missing ID"
            value={missing.id_number}
            subtitle="Incomplete"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Clock" size={20} />}
            title="Missing Hire Date"
            value={missing.hire_date}
            subtitle="Incomplete"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="AlertCircle" size={20} />}
            title="Missing Emergency"
            value={missing.emergency_contact}
            subtitle="Incomplete"
            color="amber"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Infractions Trend</h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {dateWindow.trend === 'month' ? 'Last 6 months' : 'Last 8 weeks'}
              </span>
            </div>
            <Sparkline data={infractions.trend.counts} />
            <div className="mt-4">
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Top Guards</p>
              <div className="divide-y divide-gray-200 dark:divide-gray-800">
                {infractions.top_guards.length === 0 && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 py-2">No infractions</div>
                )}
                {infractions.top_guards.slice(0, 3).map((item, index) => (
                  <div
                    key={`${item.guard?.name ?? 'guard'}-${index}`}
                    className="py-2 flex items-center justify-between"
                  >
                    <span className="text-sm text-gray-900 dark:text-gray-100">{item.guard?.name || 'Guard'}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{item.count} incidents</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Infraction Follow-ups</h2>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {infractions.followups.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No follow-ups pending</div>
              )}
              {infractions.followups.slice(0, 5).map((item) => (
                <div key={item.id} className="py-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${item.severity === 'major' ? 'bg-rose-600' : item.severity === 'moderate' ? 'bg-amber-500' : 'bg-slate-400'}`}
                    />
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {item.guard?.name || 'Guard'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 ml-4">
                    {item.type} • {item.severity} • {item.incident_date}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Top Incomplete Profiles</h2>
            <a
              href={safeRoute('hr.dashboard.compliance-export')}
              className="text-sm px-3 py-1.5 rounded-md bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
            >
              Export CSV
            </a>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {compliance.incomplete_profiles.length === 0 && (
              <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">All profiles complete</div>
            )}
            {compliance.incomplete_profiles.slice(0, 5).map((guard) => (
              <div key={guard.id} className="py-3">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  {guard.name} {guard.employee_id ? `(${guard.employee_id})` : ''}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Missing: {guard.missing.join(', ')}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
