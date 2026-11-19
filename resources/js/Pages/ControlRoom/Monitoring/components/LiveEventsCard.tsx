import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { severityVariant } from '../monitoringDisplay';
import type { MonitoringEvent } from '../monitoringTypes';

/**
 * The live events feed: incidents, flags, camera alerts and guard movements,
 * newest first.
 *
 * The severity-to-badge map used to sit inline in the page's `.map()` with a
 * cast on the result to convince the compiler it was a badge variant; it is now
 * `severityVariant`, typed against the primitive's own `BadgeVariant` union, so
 * a new severity cannot reach the badge as a string it does not understand.
 */
export default function LiveEventsCard({ events }: { events: MonitoringEvent[] }) {
  return (
    <Card className="dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Live events</h3>
          <Badge variant="secondary" className="w-fit text-xs">
            Real-time
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState
            variant="inline"
            title="No events in this window"
            description="Incidents, flags, camera alerts and guard movements for the selected time range appear here."
            icon={<IconMapper name="Inbox" size={28} />}
          />
        ) : (
          <div className="max-h-[450px] space-y-3 overflow-y-auto">
            {events.map((event, index) => (
              <div
                key={`${event.type}-${index}`}
                className="flex flex-col gap-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-700 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex-1">
                  <div className="font-medium text-gray-900 dark:text-gray-100">{event.title}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {event.description}
                    {event.site && ` - ${event.site}`}
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {new Date(event.timestamp).toLocaleString()}
                  </div>
                </div>
                <Badge variant={severityVariant(event.severity)} className="self-start text-xs capitalize sm:self-auto">
                  {event.severity}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
