import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import EmptyState from '@/Components/ui/empty-state';


interface Module {
  name: string;
  display_name: string;
  is_active: boolean;
}

interface ModuleIndexProps {
  modules: Module[];
}

export default function ModuleIndex({ modules }: ModuleIndexProps) {
  return (
    <AuthenticatedLayout header="Modules">
      <Head title="Modules" />
      <PageContainer>
        <PageHeader title="Modules" description="Review the status of each administrative module." />
        {modules.length === 0 ? (
          <Card>
            <CardContent className="py-8">
              <EmptyState title="No modules available" description="Modules will appear here when they are configured." />
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map((m) => (
              <Link
                key={m.name}
                href={safeRoute('admin.modules.summary', m.name)}
                className={`group rounded-xl border p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-950 ${
                  m.is_active
                    ? 'border-gray-200 bg-white hover:border-coin-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-coin-700'
                    : 'border-dashed border-gray-300 bg-gray-50 dark:border-gray-700 dark:bg-gray-900/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${m.is_active ? 'bg-coin-100 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}
                  >
                    <IconMapper name="grid" className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-gray-900 dark:text-gray-100">{m.display_name}</div>
                    <div
                      className={`text-xs ${m.is_active ? 'text-green-700 dark:text-green-300' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                      {m.is_active ? 'Active' : 'Inactive'}
                    </div>
                  </div>
                  <IconMapper name="arrow-right" className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
