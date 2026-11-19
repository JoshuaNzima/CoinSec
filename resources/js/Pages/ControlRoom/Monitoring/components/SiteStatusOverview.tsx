import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { coverageBadgeClass, siteStatusBadgeClass } from '../monitoringDisplay';
import type { MonitoringSite } from '../monitoringTypes';

/**
 * Every site's coverage at a glance, each row a shortcut into its drilldown.
 *
 * The two badges per row were a five-branch nested ternary written twice over
 * (the variant, then the class string, for the same value); they now call the
 * shared `monitoringDisplay` helpers, so a site row and the map legend agree
 * about what "partial" looks like.
 */
export default function SiteStatusOverview({
  sites,
  onSiteClick,
}: {
  sites: MonitoringSite[];
  onSiteClick: (site: MonitoringSite) => void;
}) {
  return (
    <Card className="dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Site status overview</h3>
      </CardHeader>
      <CardContent>
        {sites.length === 0 ? (
          <EmptyState
            variant="inline"
            title="No sites reporting"
            description="Active client sites and their coverage appear here as they report in."
            icon={<IconMapper name="MapPin" size={28} />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sites.map((site) => (
              <button
                key={site.id}
                type="button"
                onClick={() => onSiteClick(site)}
                className="flex w-full flex-col gap-2 rounded-lg bg-gray-50 p-3 text-left transition-colors hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-gray-900 dark:text-gray-100">{site.name}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    On duty: {site.onDuty ?? 0} / Required: {site.required ?? 0}
                    {site.lastUpdate ? ` - Updated ${site.lastUpdate}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {site.alerts > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {site.alerts} Alert{site.alerts > 1 ? 's' : ''}
                    </Badge>
                  )}
                  <Badge className={`text-xs capitalize ${coverageBadgeClass(site.coverageStatus)}`}>
                    {site.coverageStatus || 'unknown'}
                  </Badge>
                  <Badge className={`text-xs capitalize ${siteStatusBadgeClass(site.status)}`}>{site.status}</Badge>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
