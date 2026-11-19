import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import DownsCardList from './DownsCardList';
import DownsPagination from './DownsPagination';
import ControlRoomReportForm from './ControlRoomReportForm';
import GuardDetailsModal from './GuardDetailsModal';
import DeployCoverModal from './DeployCoverModal';
import type { Down, DownsGuardOption, Paginator } from '../types';
import type { DownsRoutes } from '../downsMeta';
import type { DownActions } from '../downActions';

/**
 * The Control Room surface: the report button, the down cards, the paginator
 * and the two dialogs the cards open (guard details and deploy coverage).
 *
 * Control Room is the only mode that paginates - it is the surface that sees
 * every down across every client - and the only one that offers Abscond, which
 * Zone Commander does not manage. Coverage is offered here and on Zone
 * Commander, but not Admin.
 *
 * The three pieces of state it holds (the report dialog, the guard details and
 * the cover target) are read by this surface alone, so the page around it stays
 * a pure shell.
 */
export default function ControlRoomDownsSection({
  downs,
  paginator,
  routes,
  actions,
  guards,
}: {
  downs: Down[];
  paginator: Paginator<Down> | null;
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
        showAbscond
        showDeployCover
      />

      {paginator && <DownsPagination paginator={paginator} />}

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Report a Down</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <ControlRoomReportForm routes={routes} onSuccess={() => setIsReportOpen(false)} />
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
