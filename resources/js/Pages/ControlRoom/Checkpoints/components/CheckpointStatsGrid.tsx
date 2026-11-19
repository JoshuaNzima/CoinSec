import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { CheckpointStats } from '../checkpointDisplay';

/**
 * The checkpoint list's four headline figures.
 *
 * The page used to hand-roll four bare `Card`s holding a label and a number,
 * with no icon and a `text-green-600` that had no `dark:` twin (contract 1.4.3).
 * Every tile is now the shared `StatCard` in a `StatGrid` (standard S2).
 */
export default function CheckpointStatsGrid({ stats }: { stats: CheckpointStats }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="MapPin" size={24} />}
        title="Total Checkpoints"
        value={stats.total}
        subtitle="Across all sites"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="CircleCheck" size={24} />}
        title="Active"
        value={stats.active}
        subtitle="Scanning-enabled"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="QrCode" size={24} />}
        title="QR Codes"
        value={stats.qr}
        subtitle="Printable checkpoints"
        color="indigo"
      />
      <StatCard
        icon={<IconMapper name="Radio" size={24} />}
        title="NFC Tags"
        value={stats.nfc}
        subtitle="Tap-to-scan points"
        color="purple"
      />
    </StatGrid>
  );
}
