import React from 'react';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { ZoneRow } from '../../types';

/**
 * The four headline figures above the zone list.
 *
 * Every figure is derived from the same `zones` array the list renders, so the
 * two can never disagree: the controller computes the per-zone
 * `active_guard_count` and `sites_count`, and this sums them rather than
 * issuing a second query.
 */
export default function ZoneStatsGrid({ zones }: { zones: ZoneRow[] }) {
  const activeZones = zones.filter((zone) => zone.status === 'active').length;
  const totalGuards = zones.reduce((sum, zone) => sum + (zone.active_guard_count ?? 0), 0);
  const totalSites = zones.reduce((sum, zone) => sum + (zone.sites_count ?? 0), 0);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard
        icon={<IconMapper name="MapPin" size={24} />}
        title="Total Zones"
        value={zones.length}
        subtitle="All zones"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="Activity" size={24} />}
        title="Active Zones"
        value={activeZones}
        subtitle="Operational"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="Users" size={24} />}
        title="Total Guards"
        value={totalGuards}
        subtitle="Across all zones"
        color="purple"
      />
      <StatCard
        icon={<IconMapper name="Building2" size={24} />}
        title="Total Sites"
        value={totalSites}
        subtitle="Assigned locations"
        color="amber"
      />
    </div>
  );
}
