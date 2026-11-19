import React from 'react';

/**
 * The badge treatments. Exported so a page can type the status-to-variant map
 * it keeps beside its data against the primitive that renders it, instead of
 * re-declaring the same union and drifting from it.
 */
export type BadgeVariant = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';

type Props = {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  style?: React.CSSProperties;
};

export function Badge({ children, variant = 'default', className = '', style }: Props) {
  const base = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium';
  const variants: Record<string, string> = {
    default: 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-100',
    secondary: 'bg-coin-100 text-coin-900 dark:bg-coin-900/30 dark:text-coin-200',
    outline: 'border border-gray-300 text-gray-700 dark:border-gray-700 dark:text-gray-200',
    success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
    warning: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/30 dark:text-yellow-200',
    destructive: 'bg-red-100 text-red-900 dark:bg-red-900/30 dark:text-red-200',
  };
  return (
    <span className={`${base} ${variants[variant] || variants.default} ${className}`} style={style}>
      {children}
    </span>
  );
}
