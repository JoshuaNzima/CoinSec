import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import DownsCardList from './DownsCardList';
import ZoneCommanderReportForm from './ZoneCommanderReportForm';
import GuardDetailsModal from './GuardDetailsModal';
import DeployCoverModal from './DeployCoverModal';
import type { Down, DownsGuardOption } from '../types';
import type { DownsRoutes } from '../downsMeta';
import type { DownActions } from '../downActions';

/**
 * The Zone Commander surface: the report button, the down cards for the zone
 * and the two dialogs the cards open (guard details and deploy coverage).
 *
 * It differs from Control Room in three ways, all of them the zone's own rules:
 * the controller sends every down at once so there is no paginator, Abscond is
 * not offered because absconding is not a zone action, and the report form
 * picks its absent guard from the zone guard list the controller already sent
 * rather than searching for one.
 */
export default function ZoneCommanderDownsSection({
  downs,
  routes,
  actions,
  guards,
}: {
  downs: Down[];
  routes: DownsRoutes;
  actions: DownActions;
  guards: DownsGuardOption[];
}) {
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [selectedGuardId, setSelectedGuardId] = useState<number | null>(null);
  const [deployCoverDown, setDeployCoverDown] = useState<Down | null>(null);

  return (
    <>
      <Button onClick={() => setIsReportOpen(true)} className="w-full bg-red-600 py-3 text-white hover:bg-red-700">
        <IconMapper name="Plus" size={18} className="mr-2" />
        Report New Down
      </Button>

      <DownsCardList
        downs={downs}
        onEscalate={actions.escalate}
        onResolve={actions.resolve}
        onAbscond={actions.abscond}
        onViewGuard={setSelectedGuardId}
        onDeployCover={setDeployCoverDown}
        showAbscond={false}
        showDeployCover
      />

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent size="xl">
          <DialogHeader>
            <DialogTitle>Report Down</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ZoneCommanderReportForm routes={routes} guards={guards} onSuccess={() => setIsReportOpen(false)} />
          </DialogBody>
        </DialogContent>
      </Dialog>

      <GuardDetailsModal
        guardId={selectedGuardId}
        routeName={routes.guardJson}
        onClose={() => setSelectedGuardId(null)}
      />

      <DeployCoverModal
        down={deployCoverDown}
        guards={guards}
        assignSiteRoute={routes.assignSite}
        onClose={() => setDeployCoverDown(null)}
      />
    </>
  );
}
