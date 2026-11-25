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
      <div className="hidden border-b border-gray-200 bg-white text-gray-950 dark:border-gray-800 dark:bg-gray-950 dark:text-white sm:block">
        <div className={containerClassName}>
          <div className="py-6 lg:py-7">
            {backLink && <div className="mb-3 text-gray-500 dark:text-gray-400">{backLink}</div>}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-red-100 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/40">
                  <IconMapper name={icon} size={22} className="text-red-900 dark:text-red-200" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold tracking-tight text-gray-950 dark:text-white md:text-[28px]">
                    {title}
                  </h1>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
                </div>
              </div>
              {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
            </div>
          </div>
        </div>
      </div>
      {actions && <div className="px-4 pt-3 sm:hidden">{actions}</div>}
    </>
  );
}
