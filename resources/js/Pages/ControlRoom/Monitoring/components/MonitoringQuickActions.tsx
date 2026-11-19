import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { ActionTile } from '@/Components/ui/ActionTile';
import IconMapper from '@/Components/IconMapper';
import { monitoringRoutes } from '../monitoringRoutes';

/**
 * The board's shortcuts: cameras, flags, a new ticket and the report surface.
 *
 * The four were hand-rolled buttons carrying emoji glyphs (`📹`, `🚨`, ...) and
 * navigating through `window.location.href` on a raw route call. They are now
 * the shared `ActionTile`, which renders a real `Link` and a lucide icon, so
 * each shortcut is keyboard-reachable, styled consistently and free of the
 * emoji-as-UI defect (standard S3).
 */
export default function MonitoringQuickActions() {
  return (
    <Card className="dark:border-gray-700 dark:bg-gray-800">
      <CardHeader>
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Quick actions</h3>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ActionTile
            icon={<IconMapper name="Video" size={18} />}
            title="View cameras"
            description="Live feeds and recordings"
            color="bg-blue-600"
            href={monitoringRoutes.cameras()}
          />
          <ActionTile
            icon={<IconMapper name="Flag" size={18} />}
            title="View flags"
            description="Open and in-progress flags"
            color="bg-red-600"
            href={monitoringRoutes.flags()}
          />
          <ActionTile
            icon={<IconMapper name="Phone" size={18} />}
            title="Create ticket"
            description="Log a support request"
            color="bg-amber-600"
            href={monitoringRoutes.tickets()}
          />
          <ActionTile
            icon={<IconMapper name="BarChart3" size={18} />}
            title="Generate report"
            description="Reports and analytics"
            color="bg-emerald-600"
            href={monitoringRoutes.reports()}
          />
        </div>
      </CardContent>
    </Card>
  );
}
