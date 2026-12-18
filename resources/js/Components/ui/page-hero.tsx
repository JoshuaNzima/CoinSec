import * as React from 'react';

type PageHeroProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
};

export function PageHero({ eyebrow, title, description, icon, actions }: PageHeroProps) {
  return (
    <section className="rounded-lg bg-coin-900 text-white dark:bg-coin-900 dark:text-white">
      <div className="mx-auto max-w-7xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {icon ? (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-white/10">{icon}</div>
            ) : null}
            <div className="max-w-4xl">
              {eyebrow ? (
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-coin-100 dark:text-coin-100">
                  {eyebrow}
                </p>
              ) : null}
              <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
              {description ? (
                <p className="mt-4 max-w-2xl text-base leading-7 text-coin-100 dark:text-coin-100 sm:text-lg">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-3 lg:justify-end">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}

export default PageHero;
