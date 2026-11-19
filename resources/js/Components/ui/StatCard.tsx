import React from 'react';
import { formatCurrencyMWK } from '@/Components/format';
import AnimatedCounter from '@/Components/ui/AnimatedCounter';

// ===================================================================
// Single consolidated StatCard — replaces all duplicate copies
// ===================================================================

/**
 * The accent palette every `StatCard` understands.
 *
 * `slate` is the neutral tier: it exists because two pages - the Training
 * dashboard's "Pending Assignment" tile and the clients list - needed a
 * colourless accent and forked the whole card to get one (design contract
 * banned pattern 8.4). Rule 3.3.1 says extend the primitive, so it is here.
 */
export type StatCardColor =
  'red' | 'blue' | 'green' | 'amber' | 'purple' | 'cyan' | 'emerald' | 'rose' | 'indigo' | 'slate';

/** Runtime list of `StatCardColor`, in declaration order. */
export const STAT_CARD_COLORS: readonly StatCardColor[] = [
  'red',
  'blue',
  'green',
  'amber',
  'purple',
  'cyan',
  'emerald',
  'rose',
  'indigo',
  'slate',
];

/**
 * Coerce a server-supplied colour string into the palette.
 *
 * Controllers send the accent as a plain string. An unrecognised value would
 * index `colorMap` to `undefined` and crash the card, so an unknown colour
 * falls back instead - a wrong shade beats a blank page.
 */
export function toStatCardColor(color: string, fallback: StatCardColor = 'blue'): StatCardColor {
  return (STAT_CARD_COLORS as readonly string[]).includes(color) ? (color as StatCardColor) : fallback;
}

export interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: number | string;
  subtitle: string;
  color: StatCardColor;
  onClick?: () => void;
  isCurrency?: boolean;
  isPercentage?: boolean;
  className?: string;
}

const colorMap: Record<StatCardColor, { bg: string; border: string; icon: string; text: string }> = {
  red: {
    bg: 'bg-red-50 dark:bg-red-950/20',
    border: 'border-red-200 dark:border-red-800',
    icon: 'bg-red-600 text-white',
    text: 'text-red-700 dark:text-red-300',
  },
  blue: {
    bg: 'bg-blue-50 dark:bg-blue-950/20',
    border: 'border-blue-200 dark:border-blue-800',
    icon: 'bg-blue-600 text-white',
    text: 'text-blue-700 dark:text-blue-300',
  },
  green: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    icon: 'bg-emerald-600 text-white',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  amber: {
    bg: 'bg-amber-50 dark:bg-amber-950/20',
    border: 'border-amber-200 dark:border-amber-800',
    icon: 'bg-amber-600 text-white',
    text: 'text-amber-700 dark:text-amber-300',
  },
  purple: {
    bg: 'bg-purple-50 dark:bg-purple-950/20',
    border: 'border-purple-200 dark:border-purple-800',
    icon: 'bg-purple-600 text-white',
    text: 'text-purple-700 dark:text-purple-300',
  },
  cyan: {
    bg: 'bg-cyan-50 dark:bg-cyan-950/20',
    border: 'border-cyan-200 dark:border-cyan-800',
    icon: 'bg-cyan-600 text-white',
    text: 'text-cyan-700 dark:text-cyan-300',
  },
  emerald: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/20',
    border: 'border-emerald-200 dark:border-emerald-800',
    icon: 'bg-emerald-600 text-white',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  rose: {
    bg: 'bg-rose-50 dark:bg-rose-950/20',
    border: 'border-rose-200 dark:border-rose-800',
    icon: 'bg-rose-600 text-white',
    text: 'text-rose-700 dark:text-rose-300',
  },
  indigo: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/20',
    border: 'border-indigo-200 dark:border-indigo-800',
    icon: 'bg-indigo-600 text-white',
    text: 'text-indigo-700 dark:text-indigo-300',
  },
  slate: {
    bg: 'bg-slate-50 dark:bg-slate-950/20',
    border: 'border-slate-200 dark:border-slate-800',
    icon: 'bg-slate-600 text-white',
    text: 'text-slate-700 dark:text-slate-300',
  },
};

export function StatCard({
  icon,
  title,
  value,
  subtitle,
  color,
  onClick,
  isCurrency,
  isPercentage,
  className = '',
}: StatCardProps) {
  const colors = colorMap[color];
  const numericValue = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]/g, '')) || 0 : value;

  return (
    <div
      onClick={onClick}
      className={`${colors.bg} ${colors.border} ${onClick ? 'cursor-pointer hover:shadow-lg' : ''} rounded-xl border p-5 transition-all duration-300 hover:scale-[1.02] ${className}`}
    >
      <div className="flex items-start justify-between">
        <div className={`${colors.icon} p-3 rounded-lg shadow-md`}>{icon}</div>
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {isCurrency ? (
            formatCurrencyMWK(numericValue)
          ) : typeof value === 'number' ? (
            <AnimatedCounter value={numericValue} suffix={isPercentage ? '%' : ''} />
          ) : (
            value
          )}
        </p>
        <p className={`text-sm font-medium ${colors.text} mt-1`}>{title}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

export default StatCard;
