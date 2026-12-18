import React from 'react';
import { router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

interface UserManagementTabsProps {
  current: 'staff' | 'clients';
  isSuperAdmin: boolean;
}

export default function UserManagementTabs({ current, isSuperAdmin }: UserManagementTabsProps) {
  const tabs = [
    { id: 'staff' as const, label: 'Staff & system users' },
    ...(isSuperAdmin ? [{ id: 'clients' as const, label: 'Client users' }] : []),
  ];

  return (
    <nav
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-gray-900"
      role="tablist"
      aria-label="User types"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={current === tab.id}
          aria-current={current === tab.id ? 'page' : undefined}
          onClick={() =>
            router.get(
              safeRoute('admin.users.index'),
              tab.id === 'clients' ? { type: 'clients' } : {},
              { preserveScroll: true, preserveState: true },
            )
          }
          className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            current === tab.id
              ? 'bg-coin-700 text-white shadow-sm dark:bg-coin-600'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
