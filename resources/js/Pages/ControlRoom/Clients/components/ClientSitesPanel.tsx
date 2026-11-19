import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { clientStatusBadgeClass, clientStatusLabel } from '../clientDisplay';
import type { ClientQrLayout } from '../clientRoutes';
import type { ClientSiteRow } from '../clientTypes';

// ===================================================================
// Client sites & QR panel (master Wave 3.1, Control Room cluster)
// ===================================================================
// One card per site, each carrying the site's QR id and its four QR actions.
// The panel was inline in the show page's "Sites & QR Codes" tab; the four
// handlers now arrive from `useClientQr` rather than being spelled out per
// button in the page body.
// ===================================================================

export interface ClientSitesPanelProps {
  sites: ClientSiteRow[];
  onViewQr: (site: ClientSiteRow) => void;
  onDownloadQr: (site: ClientSiteRow) => void;
  onPrintQr: (site: ClientSiteRow, layout: ClientQrLayout) => void;
}

export default function ClientSitesPanel({ sites, onViewQr, onDownloadQr, onPrintQr }: ClientSitesPanelProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Sites & QR Codes</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Every location this client operates, with the QR code guards scan on arrival.
        </p>
      </CardHeader>
      <CardContent>
        {sites.length === 0 ? (
          <EmptyState
            icon={<IconMapper name="MapPin" size={36} />}
            title="No sites yet."
            description="This client has no locations on record."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sites.map((site) => (
              <div key={site.id} className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-gray-900 dark:text-gray-100">{site.name}</div>
                    {site.qr_code ? (
                      <div className="mt-1 font-mono text-xs text-gray-500 dark:text-gray-400">{site.qr_code}</div>
                    ) : null}
                  </div>
                  {site.status ? (
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-xs ${clientStatusBadgeClass(site.status)}`}
                    >
                      {clientStatusLabel(site.status)}
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => onViewQr(site)}>
                    <IconMapper name="QrCode" size={14} />
                    View QR
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => onDownloadQr(site)}>
                    <IconMapper name="Download" size={14} />
                    Download
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => onPrintQr(site, 'portrait')}>
                    <IconMapper name="Printer" size={14} />
                    Print
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => onPrintQr(site, 'landscape')}>
                    <IconMapper name="Printer" size={14} />
                    Print Landscape
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
