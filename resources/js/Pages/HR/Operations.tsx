import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import MiniStat from '@/Components/ui/MiniStat';
import DashboardNav from '@/Components/HR/DashboardNav';
import { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface OperationsPageProps extends PageProps {
  metrics: {
    checklists: {
      onboarding_active: number;
      offboarding_active: number;
      due_soon: number;
      overdue: number;
      due_items: Array<{
        id: number;
        title: string;
        due_date: string | null;
        checklist: { type: string; guard: { name: string } | null } | null;
      }>;
    };
    benefits: { active_enrollments: number };
    compensation: { pending_changes: number };
    safety: { open_incidents: number };
    medical: { active_memberships: number };
    pensions: { active_enrollments: number };
  };
}

export default function Operations() {
  const { auth, metrics } = usePage<OperationsPageProps>().props;
  const [completingId, setCompletingId] = useState<number | null>(null);
  const { checklists } = metrics;
  const summaryCards = [
    { title: 'Benefits', value: metrics.benefits.active_enrollments, subtitle: 'Active enrollments' },
    { title: 'Compensation', value: metrics.compensation.pending_changes, subtitle: 'Pending changes' },
    { title: 'Safety', value: metrics.safety.open_incidents, subtitle: 'Open incidents' },
    { title: 'Medical', value: metrics.medical.active_memberships, subtitle: 'Active memberships' },
    { title: 'Pensions', value: metrics.pensions.active_enrollments, subtitle: 'Active enrollments' },
  ];

  const markItemDone = (id: number) => {
    setCompletingId(id);
    router.patch(
      safeRoute('hr.checklists.items.update', { item: id }),
      { status: 'done' },
      { preserveScroll: true, onFinish: () => setCompletingId(null) },
    );
  };

  return (
    <AuthenticatedLayout header="HR Operations" user={auth?.user}>
      <Head title="HR Operations" />
      <PageContainer>
        <PageHeader title={"HR Operations"} />
      <DashboardNav active="operations" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">HR Operations</h1>
        <Card className="p-5 dark:bg-gray-800 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">On/Offboarding Status</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <MiniStat label="Onboarding" value={checklists.onboarding_active} />
            <MiniStat label="Offboarding" value={checklists.offboarding_active} />
            <MiniStat label="Due Soon (7d)" value={checklists.due_soon} />
            <MiniStat label="Overdue" value={checklists.overdue} />
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {checklists.due_items.length === 0 && (
              <div className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">No items due soon</div>
            )}
            {checklists.due_items.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{item.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {item.checklist?.guard?.name || 'Guard'} • Due: {item.due_date}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => markItemDone(item.id)}
                  disabled={completingId === item.id}
                  className="px-3 py-1.5 text-xs rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white"
                >
                  {completingId === item.id ? 'Completing…' : 'Mark done'}
                </button>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {summaryCards.map((card) => (
            <Card key={card.title} className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <h2 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">{card.title}</h2>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{card.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{card.subtitle}</p>
            </Card>
          ))}
        </div>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
