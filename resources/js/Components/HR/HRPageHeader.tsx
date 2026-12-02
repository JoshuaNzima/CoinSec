import * as React from 'react';

type HRPageHeaderProps = React.HTMLAttributes<HTMLDivElement> & {
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export default function HRPageHeader({ title, description, actions, className = '', ...props }: HRPageHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-5 ${className}`}
      {...props}
    >
      <div className="flex min-w-0 items-start gap-4">
        <div className="mt-1 h-10 w-1 shrink-0 rounded-full bg-coin-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest text-coin-700 dark:text-coin-300">
            Human Resources
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">{title}</h1>
          {description ? <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{description}</p> : null}
        </div>
      </div>
      {actions ? (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">{actions}</div>
      ) : null}
    </div>
  );
}
