import React from 'react';
import IconMapper from '@/Components/IconMapper';

interface ClientPageHeaderProps {
  title: string;
  subtitle: string;
  icon: string;
  actions?: React.ReactNode;
  /** Optional back-link rendered above the title (e.g. detail pages). */
  backLink?: React.ReactNode;
  /** Restrict the inner content width (e.g. detail pages use max-w-4xl). */
  containerClassName?: string;
}

/**
 * Shared desktop page header for the Client Portal.
 * Mobile titles belong in the shared app bar; page actions remain visible below it.
 */
export default function ClientPageHeader({
  title,
  subtitle,
  icon,
  actions,
  backLink,
  containerClassName = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8',
}: ClientPageHeaderProps) {
  return (
    <>
      <div className="relative isolate hidden overflow-hidden border-b border-rose-100/80 bg-gradient-to-br from-white via-rose-50/60 to-amber-50/40 text-gray-950 dark:border-gray-800 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/30 dark:text-white sm:block">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-2/5">
          <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full bg-rose-200/35 blur-3xl dark:bg-red-700/10" />
          <div className="absolute -bottom-36 right-1/4 h-64 w-64 rounded-full bg-amber-100/60 blur-3xl dark:bg-amber-500/5" />
        </div>
        <div className={`${containerClassName} relative`}>
          <div className="py-7 lg:py-9">
            {backLink && <div className="mb-3 text-gray-500 dark:text-gray-400">{backLink}</div>}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-red-700 via-red-800 to-red-950 text-white shadow-lg shadow-red-950/20 ring-1 ring-red-950/10 dark:ring-white/10">
                  <IconMapper name={icon} size={24} className="text-amber-100" />
                </div>
                <div className="min-w-0">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-red-800 dark:text-red-300">
                    Client portal
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white md:text-3xl">
                    {title}
                  </h1>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
                </div>
              </div>
              {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
            </div>
          </div>
        </div>
      </div>
      {actions && (
        <div className="flex items-center justify-end bg-gradient-to-r from-rose-50 to-white px-4 pt-3 dark:from-gray-900 dark:to-gray-950 sm:hidden [&>button]:min-h-11 [&>button]:w-full">
          {actions}
        </div>
      )}
    </>
  );
}
