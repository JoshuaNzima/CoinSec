import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import IconMapper from '@/Components/IconMapper';
import type { ScanTagTab } from '@/types/scanTags';

interface ScanTagsTabsProps {
  value: ScanTagTab;
  onChange: (tab: ScanTagTab) => void;
}

/** The two read surfaces, each with the window it covers spelled out. */
const TABS: { value: ScanTagTab; label: string; icon: string; hint: string }[] = [
  {
    value: 'live',
    label: 'Live',
    icon: 'Radio',
    hint: 'The last 24 hours, grouped by site and refreshed as scans arrive',
  },
  {
    value: 'history',
    label: 'History',
    icon: 'History',
    hint: 'Every previous scan, filtered by date range and searchable',
  },
];

/**
 * The Live / History pair. The selection lives in the URL, so a tab is
 * shareable and the back button returns to the tab the operator left.
 */
export function ScanTagsTabs({ value, onChange }: ScanTagsTabsProps) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as ScanTagTab)}>
      <TabsList className="h-auto gap-1 rounded-lg border border-gray-200 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-800/80">
        {TABS.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            title={tab.hint}
            aria-label={tab.hint}
            className="gap-2 px-3 py-1.5 text-gray-700 data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:text-gray-200 dark:data-[state=active]:bg-gray-950 dark:data-[state=active]:text-gray-50"
          >
            <IconMapper name={tab.icon} size={16} />
            <span>{tab.label}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export default ScanTagsTabs;
