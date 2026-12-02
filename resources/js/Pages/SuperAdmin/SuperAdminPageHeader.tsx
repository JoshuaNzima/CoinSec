import React from 'react';
import IconMapper from '@/Components/IconMapper';

interface SuperAdminPageHeaderProps {
  title: string;
  description: string;
  iconName: string;
  eyebrow?: string;
  actions?: React.ReactNode;
}

export default function SuperAdminPageHeader({
  title,
  description,
  iconName,
  eyebrow = 'SYSTEM ADMINISTRATION',
  actions,
}: SuperAdminPageHeaderProps) {
  return (
    <header className="relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-slate-900/90">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-red-700 via-red-500 to-rose-300" />
      <div className="flex min-w-0 items-center gap-4 pl-1">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-100 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
          <IconMapper name={iconName} size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-red-700 dark:text-red-300">{eyebrow}</p>
          <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">{description}</p>
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div> : null}
    </header>
  );
}
