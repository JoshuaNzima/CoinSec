import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';

type TrainingPageHeaderProps = {
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export default function TrainingPageHeader({ title, description, actions }: TrainingPageHeaderProps) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coin-50 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
          <IconMapper name="GraduationCap" size={20} />
        </div>
        <div className="min-w-0">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-coin-700 dark:text-coin-300">
            Training
          </p>
          <PageHeader title={title} description={description} className="gap-1" />
        </div>
      </div>
      {actions ? <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">{actions}</div> : null}
    </header>
  );
}
