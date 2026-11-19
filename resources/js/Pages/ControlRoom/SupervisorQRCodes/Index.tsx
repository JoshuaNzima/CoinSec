import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import CheckpointQrDialog from '../Checkpoints/components/CheckpointQrDialog';
import QrStatsGrid from './components/QrStatsGrid';
import QrTabNav from './components/QrTabNav';
import SiteQrPanel from './components/SiteQrPanel';
import CheckpointQrList from './components/CheckpointQrList';
import ZonesOverviewCard from './components/ZonesOverviewCard';
import { flattenSites, selectQrCheckpoints, splitSitesByQr, summariseQrCodes } from './qrCodeDisplay';
import { qrCodeRoutes } from './qrCodeRoutes';
import { openSiteQrPrint, startDownload } from './qrCodeWindows';
import { useCheckpointQrDialog } from './useCheckpointQrDialog';
import type { QrCodePageProps, QrSite, QrTab } from './qrCodeTypes';

/**
 * QR code management for sites, zones and checkpoints.
 *
 * A shell since this cluster. The page used to be 422 lines holding twelve raw
 * named-route calls, the whole checkpoint list, both site lists, the zone card
 * and the QR dialog, and it read the controller's `checkpoints` prop as an
 * array although the controller paginates it - so `checkpoints.filter` threw on
 * every render and the whole page died before it drew a single tile.
 *
 * What is left is what an operator changes here (which tab, which QR is open)
 * and one line of markup per section. The two halves of the checkpoint list,
 * the two site panels and the zone card are components; the derivations are
 * `qrCodeDisplay`; the ten routes resolve through `qrCodeRoutes`,
 * `checkpointRoutes` and `clientRoutes`; and the dialog is the checkpoints
 * cluster's own.
 */
const QrCodeManagement: React.FC<QrCodePageProps> = ({ zones = [], checkpoints }) => {
  const [tab, setTab] = useState<QrTab>('sites');
  const qrDialog = useCheckpointQrDialog();

  // The controller paginates the checkpoint list; `data` is the rows.
  const checkpointRows = useMemo(() => checkpoints?.data ?? [], [checkpoints]);

  const sites = useMemo(() => flattenSites(zones), [zones]);
  const { withQr, withoutQr } = useMemo(() => splitSitesByQr(sites), [sites]);
  const qrCheckpoints = useMemo(() => selectQrCheckpoints(checkpointRows), [checkpointRows]);
  const totals = useMemo(() => summariseQrCodes(zones, checkpointRows), [zones, checkpointRows]);

  const handlePrintSite = (site: QrSite) => openSiteQrPrint(site.id, 'portrait');

  return (
    <AuthenticatedLayout header="QR Code Management">
      <Head title="QR Code Management" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="QR Codes"
            description="Generate, view and print the QR codes for sites, zones and checkpoints."
            actions={
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" onClick={() => startDownload(qrCodeRoutes.downloadBulk())}>
                  <IconMapper name="Download" size={16} className="mr-1" />
                  Download all
                </Button>
                <Button variant="outline" onClick={() => startDownload(qrCodeRoutes.downloadSaved())}>
                  <IconMapper name="Archive" size={16} className="mr-1" />
                  Download saved
                </Button>
              </div>
            }
            className="mb-6"
          />

          <div className="mb-6">
            <QrStatsGrid totals={totals} />
          </div>

          <QrTabNav
            value={tab}
            siteCount={sites.length}
            checkpointCount={qrCheckpoints.length}
            onChange={setTab}
          />

          {tab === 'sites' ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SiteQrPanel
                title="Sites with QR Codes"
                description="Sites whose QR code has been generated. View it, or print the branded sheet."
                sites={withQr}
                variant="withQr"
                emptyMessage="No sites with QR codes found."
                onPrint={handlePrintSite}
              />
              <SiteQrPanel
                title="Sites Needing QR Codes"
                description="Sites without a QR code. Opening one generates and stores its code."
                sites={withoutQr}
                variant="withoutQr"
                emptyMessage="All sites have QR codes generated."
                onPrint={handlePrintSite}
                footer={
                  withoutQr.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => startDownload(qrCodeRoutes.downloadBulk())}
                      className="inline-flex items-center gap-2 text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                    >
                      <IconMapper name="RefreshCw" size={14} />
                      Generate and download every missing QR code
                    </button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <CheckpointQrList
              checkpoints={qrCheckpoints}
              onViewQr={qrDialog.openDialog}
              onPrint={qrDialog.printPortrait}
            />
          )}

          <ZonesOverviewCard zones={zones} />
        </div>
      </div>

      <CheckpointQrDialog
        open={qrDialog.open}
        checkpoint={qrDialog.checkpoint}
        onPrintPortrait={qrDialog.printPortrait}
        onPrintLandscape={qrDialog.printLandscape}
        onClose={qrDialog.closeDialog}
      />
    </AuthenticatedLayout>
  );
};

export default QrCodeManagement;
