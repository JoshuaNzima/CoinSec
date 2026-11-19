import { useEffect, useState } from 'react';
import { Card } from '@/Components/ui/card';
import { DashboardTheme } from '../types';

interface DashboardHeroProps {
  theme: DashboardTheme;
  understaffedSites: number;
  clientsWithoutActiveSites: number;
}

export function DashboardHero({ theme, understaffedSites, clientsWithoutActiveSites }: DashboardHeroProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const hasCoverageIssues = understaffedSites > 0 || clientsWithoutActiveSites > 0;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-300">System time</p>
          <p className="font-mono text-lg font-semibold text-gray-900 dark:text-gray-100">
            {currentTime.toLocaleTimeString('en-US', { hour12: false })}
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 dark:border-gray-800 dark:bg-gray-950">
          <span className={`h-2.5 w-2.5 rounded-full ${hasCoverageIssues ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-300">{theme.statusLabel}</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {understaffedSites > 0
                ? `${understaffedSites} Understaffed`
                : clientsWithoutActiveSites > 0
                  ? `${clientsWithoutActiveSites} Client${clientsWithoutActiveSites === 1 ? '' : 's'} Need Sites`
                  : 'All Sites Covered'}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
