import * as React from 'react';

type PageHeroProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export function PageHero({ eyebrow, title, description, actions }: PageHeroProps) {
  return (
    <section className="bg-coin-900 text-white dark:bg-coin-900 dark:text-white">
      <div className="mx-auto max-w-7xl p-6 sm:p-8">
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
          {actions ? <div className="mt-7 flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}

export default PageHero;
