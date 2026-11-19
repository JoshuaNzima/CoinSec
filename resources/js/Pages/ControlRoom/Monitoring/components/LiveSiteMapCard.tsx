import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import GuardLocationMap from '@/Components/Map/GuardLocationMap';
import { COVERAGE_LEGEND } from '../monitoringDisplay';
import type { MonitoringGuard, MonitoringSite } from '../monitoringTypes';

/**
 * The live coverage map, its heading and its legend.
 *
 * The map itself is the shared `GuardLocationMap`; this card owns the frame
 * around it - the title, the four-state legend and the click-through to a
 * site's drilldown. The legend's dot colours come from `monitoringDisplay`,
 * the same mapping the site-status list badges use, so the colour a state
 * carries on the map is the colour it carries in the list.
 */
export default function LiveSiteMapCard({
  guards,
  sites,
  onSiteClick,
  showCountsOverlay,
  scaleByRequired,
}: {
  guards: MonitoringGuard[];
  sites: MonitoringSite[];
  onSiteClick: (site: MonitoringSite) => void;
  showCountsOverlay: boolean;
  scaleByRequired: boolean;
}) {
  return (
    <Card className="dark:border-gray-700 dark:bg-gray-800 xl:col-span-2">
      <CardHeader>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Live site coverage</h3>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-400">
          {COVERAGE_LEGEND.map((entry) => (
            <span key={entry.label} className="flex items-center gap-1">
              <span className={`inline-block h-2 w-2 rounded-full ${entry.dotClassName}`} />
              {entry.label}
            </span>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative h-[500px]">
          <GuardLocationMap
            guards={guards}
            sites={sites}
            onSiteClick={onSiteClick}
            showCountsOverlay={showCountsOverlay}
            scaleByRequired={scaleByRequired}
          />
        </div>
      </CardContent>
    </Card>
  );
}
