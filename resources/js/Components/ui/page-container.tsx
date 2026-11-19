import * as React from 'react';

/**
 * The canonical page body (design contract section 2).
 *
 * `AppShellLayout` already owns the page background, the `max-w-7xl` cap and
 * the horizontal gutters (`px-2 sm:px-4 md:px-8`) plus the outer vertical
 * padding. Pages therefore must NOT re-apply any of those - doing so produced
 * the double-gutter, inconsistent-rhythm pages the contract exists to remove.
 *
 * What a page does own is the *rhythm between its own blocks*. That is the
 * single thing `PageContainer` expresses, and the single place to change it.
 */
type PageContainerProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  /**
   * `default` - the standard page rhythm.
   * `flush` - no vertical spacing, for a page that is one full-width surface
   * (a map, a single table, an embedded editor).
   */
  spacing?: 'default' | 'flush';
};

const spacingClasses: Record<NonNullable<PageContainerProps['spacing']>, string> = {
  default: 'space-y-4 sm:space-y-6',
  flush: '',
};

export function PageContainer({ children, spacing = 'default', className = '', ...props }: PageContainerProps) {
  return (
    <div className={`${spacingClasses[spacing]} ${className}`} {...props}>
      {children}
    </div>
  );
}

/**
 * The canonical stat-card row (design contract section 2.2).
 *
 * Two columns on phones, then the widest tier the row can take. `StatCard`
 * tiles are placed here so every dashboard's KPI row has the same column
 * count, gap and wrap point - before this existed the app used at least four
 * different combinations (`md:grid-cols-4`, `lg:grid-cols-4`, `gap-3`,
 * `gap-4`, ...).
 */
type StatGridProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode;
  /**
   * `2`, `3` or `4` when the row is genuinely narrower than the default.
   * `6` for a wide row: three columns from `lg`, six from `xl`.
   */
  columns?: 2 | 3 | 4 | 6;
};

const columnClasses: Record<NonNullable<StatGridProps['columns']>, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
  6: 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
};

export function StatGrid({ children, columns = 4, className = '', ...props }: StatGridProps) {
  return (
    <div className={`grid ${columnClasses[columns]} gap-3 sm:gap-4 ${className}`} {...props}>
      {children}
    </div>
  );
}

export default PageContainer;
