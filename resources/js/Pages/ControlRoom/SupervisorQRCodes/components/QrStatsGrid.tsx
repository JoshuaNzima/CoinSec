import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { QrCodeTotals } from '../qrCodeTypes';

// ===================================================================
// QR code KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The headline figures. The old page hand-rolled four bare `Card`s with a
// heading and a number each - five class strings per tile, no icon, and the
// count computed inline from a `checkpoints.filter(...)` that threw before it
// could render anything. They are the shared `StatCard` in a `StatGrid` now
// (standard S2), fed by `summariseQrCodes` so the tiles and the two lists
// below them can only ever agree.
// ===================================================================

export default function QrStatsGrid({ totals }: { totals: QrCodeTotals }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="MapPin" size={24} />}
        title="Sites"
        value={totals.sites}
        subtitle={`Across ${totals.zones} ${totals.zones === 1 ? 'zone' : 'zones'}`}
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="QrCode" size={24} />}
        title="Sites with QR"
        value={totals.sitesWithQr}
        subtitle="Ready to scan"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="CircleAlert" size={24} />}
        title="Awaiting QR"
        value={totals.sitesWithoutQr}
        subtitle="Generate on first view"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="ScanLine" size={24} />}
        title="QR Checkpoints"
        value={totals.checkpoints}
        subtitle={`${totals.activeCheckpoints} active`}
        color="indigo"
      />
      <StatCard
        icon={<IconMapper name="Layers" size={24} />}
        title="Zones"
        value={totals.zones}
        subtitle="With a site list"
        color="slate"
      />
    </StatGrid>
  );
}
