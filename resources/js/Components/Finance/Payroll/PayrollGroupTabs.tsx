import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';

type PayrollMode = 'guards' | 'staff';

export default function PayrollGroupTabs({ mode }: { mode?: PayrollMode }) {
  const { url } = usePage<PageProps>();
  const params = new URLSearchParams(url.split('?')[1] || '');
  const activeMode: PayrollMode = params.has('mode')
    ? params.get('mode') === 'staff'
      ? 'staff'
      : 'guards'
    : (mode ?? 'guards');

  const hrefFor = (mode: PayrollMode) => {
    const nextParams = new URLSearchParams(params);
    nextParams.set('mode', mode);

    return `?${nextParams.toString()}`;
  };

  return (
    <nav
      aria-label="Payroll group"
      className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 sm:inline-flex dark:bg-gray-800"
    >
      {(
        [
          ['guards', 'Guards payroll'],
          ['staff', 'Staff payroll'],
        ] as const
      ).map(([mode, label]) => (
        <Link
          key={mode}
          href={hrefFor(mode)}
          aria-current={activeMode === mode ? 'page' : undefined}
          className={`inline-flex min-h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-coin-500 ${
            activeMode === mode
              ? 'bg-white text-coin-800 shadow-sm dark:bg-gray-950 dark:text-coin-200'
              : 'text-gray-600 hover:bg-white/70 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-gray-100'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
