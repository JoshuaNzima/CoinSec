import { Link } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

const PAGES = [
  { id: 'overview', label: 'Overview', route: 'hr.dashboard' },
  { id: 'recruitment', label: 'Recruitment', route: 'hr.dashboard.recruitment' },
  { id: 'compliance', label: 'Compliance', route: 'hr.dashboard.compliance' },
  { id: 'operations', label: 'Operations', route: 'hr.dashboard.operations' },
] as const;

export type DashboardPageId = (typeof PAGES)[number]['id'];

export default function DashboardNav({ active }: { active: DashboardPageId }) {
  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-6 overflow-x-auto">
        {PAGES.map((page) => (
          <Link
            key={page.id}
            href={safeRoute(page.route)}
            aria-current={active === page.id ? 'page' : undefined}
            className={`py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
              active === page.id
                ? 'border-red-600 text-red-600 dark:border-red-400 dark:text-red-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            {page.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
