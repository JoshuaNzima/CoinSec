import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';

interface SuperAdminActionCardProps {
  title: string;
  description: string;
  iconName: string;
  href: string;
  category?: string;
}

export default function SuperAdminActionCard({
  title,
  description,
  iconName,
  href,
  category = 'WORKSPACE',
}: SuperAdminActionCardProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-44 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-red-900"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-slate-700 transition-colors group-hover:border-red-100 group-hover:bg-red-50 group-hover:text-red-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:group-hover:border-red-900/60 dark:group-hover:bg-red-950/50 dark:group-hover:text-red-300">
          <IconMapper name={iconName} size={21} />
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition-colors group-hover:bg-red-50 group-hover:text-red-700 dark:text-slate-500 dark:group-hover:bg-red-950/50 dark:group-hover:text-red-300">
          <IconMapper name="ArrowUpRight" size={17} />
        </span>
      </div>
      <div className="mt-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">
          {category}
        </p>
        <h2 className="mt-1 text-base font-semibold text-slate-900 group-hover:text-red-800 dark:text-slate-100 dark:group-hover:text-red-200">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </Link>
  );
}
