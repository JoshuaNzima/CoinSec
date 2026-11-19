import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { ActionTile } from '@/Components/ui/ActionTile';
import { safeRoute } from '@/utils/route';

/**
 * The three shortcuts off the bottom of the supervisor dashboard.
 *
 * `ActionTile` already treats an unresolvable `href` as inert, so a missing
 * route degrades to nothing rather than a dead link (design contract 5.2.3).
 */
export default function SupervisorQuickLinks() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <ActionTile
        icon={<IconMapper name="ClipboardList" size={22} />}
        title="View Attendance"
        description="Check daily records"
        href={safeRoute('supervisor.attendance')}
        color="bg-coin-600"
      />
      <ActionTile
        icon={<IconMapper name="BarChart3" size={22} />}
        title="Analytics"
        description="Detailed metrics"
        href={safeRoute('supervisor.analytics')}
        color="bg-blue-600"
      />
      <ActionTile
        icon={<IconMapper name="Users" size={22} />}
        title="Manage Guards"
        description="Check-in and out guards"
        href={safeRoute('supervisor.guards')}
        color="bg-green-600"
      />
    </div>
  );
}
