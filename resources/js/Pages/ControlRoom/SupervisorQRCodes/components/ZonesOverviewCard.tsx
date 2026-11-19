import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { zoneSummaryLabel } from '../qrCodeDisplay';
import type { QrZone } from '../qrCodeTypes';

/**
 * The zone list under the tabs.
 *
 * The old card printed `{z.code ?? 'No code'} - {z.sites?.length ?? 0} sites -
 * {z.checkpoints_count ?? 0} checkpoints`, reading a `checkpoints_count` the
 * controller never selects - `SupervisorQRCodesController::index` maps zones
 * with `id`, `name`, `code`, `description` and their sites, and no count - so
 * every row ended in "0 checkpoints". The caption is now built only from what
 * the payload carries (`zoneSummaryLabel`), and the missing count is recorded
 * as a controller question rather than printed as a figure.
 */

export default function ZonesOverviewCard({ zones }: { zones: QrZone[] }) {
  return (
    <Card className="mt-6">
      <CardHeader>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Zones Overview</h2>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {zones.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No zones found.</p>
          ) : (
            zones.map((zone) => (
              <div
                key={zone.id}
                className="rounded-lg border border-gray-200 bg-white/60 p-3 dark:border-gray-800 dark:bg-gray-950/20"
              >
                <div className="truncate font-medium text-gray-900 dark:text-gray-100">{zone.name}</div>
                <div className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {zoneSummaryLabel(zone)}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
