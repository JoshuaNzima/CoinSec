import React, { useState } from 'react';
import { Card } from '@/Components/ui/card';
import { formatCurrencyMWK } from '@/Components/format';

// ===================================================================
// Single consolidated KpiSection — extracted from Admin/Dashboard.tsx
// ===================================================================

export interface KpiSectionItem {
  label: string;
  key: string;
  prefix?: string;
  suffix?: string;
}

export interface KpiSectionProps {
  title: string;
  subtitle?: string;
  data?: Record<string, unknown>;
  items: KpiSectionItem[];
  linkMap?: Record<string, string>;
}

export function KpiSection({ title, subtitle, data = {}, items, linkMap = {} }: KpiSectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
          {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <button
          type="button"
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm transition ${
            open
              ? 'bg-red-100 text-red-900 hover:bg-red-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
          }`}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      {open && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {items.map((i) => {
            const rawValue = data?.[i.key] ?? 0;
            const isCurrency = i.prefix === '$';
            const display = isCurrency
              ? formatCurrencyMWK(Number(rawValue))
              : `${i.prefix ?? ''}${String(rawValue)}${i.suffix ?? ''}`;
            const routeName = linkMap[i.key];

            const content = (
              <>
                <div className="text-xs text-gray-500 dark:text-gray-400">{i.label}</div>
                <div className="text-xl font-bold text-gray-900 dark:text-gray-100">{display}</div>
              </>
            );

            return routeName ? (
              <button
                key={i.key}
                onClick={() => (window.location.href = route(routeName))}
                className="text-left p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950/40 hover:bg-gray-50 dark:hover:bg-gray-900 transition"
              >
                {content}
              </button>
            ) : (
              <div
                key={i.key}
                className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950/40"
              >
                {content}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default KpiSection;
