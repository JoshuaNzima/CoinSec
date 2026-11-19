import React from 'react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { clientRoutes } from '../../Clients/clientRoutes';
import QrStatusBadge from './QrStatusBadge';
import type { QrSite } from '../qrCodeTypes';

// ===================================================================
// Site QR row (master Wave 3.1, Control Room cluster)
// ===================================================================
// One site in either of the two panels. Two fixes live here:
//
// 1. "Generate" was an Inertia `<Link>` pointing at `clients.sites.qr`, which
//    answers `image/png`. Inertia expects an Inertia response from every visit
//    and raises its "invalid response" error on anything else, so the button
//    that advertises "click to generate a QR code" opened an error dialog. The
//    endpoint does generate the code server-side (it backfills a missing
//    `qr_code`), so the action is right and the client was wrong: it is a plain
//    anchor in a new tab now, exactly like the "View QR" beside it.
// 2. Both actions were hand-styled `<a>`/`<button>` pairs with the same six
//    classes; they are the shared `Button` (standard S2).
// ===================================================================

export interface SiteQrRowProps {
  site: QrSite;
  /** `withQr` shows the code and its actions; `withoutQr` offers Generate. */
  variant: 'withQr' | 'withoutQr';
  onPrint: (site: QrSite) => void;
}

export default function SiteQrRow({ site, variant, onPrint }: SiteQrRowProps) {
  const qrImageUrl = clientRoutes.siteQr(site.id);

  return (
    <div className="rounded-lg border border-gray-200 bg-white/60 p-3 dark:border-gray-800 dark:bg-gray-950/20">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-medium text-gray-900 dark:text-gray-100">{site.name}</div>
          <div className="mt-0.5 font-mono text-xs text-coin-600 dark:text-coin-400">
            {site.qr_code ?? 'No QR code generated'}
          </div>
          <div className="mt-1">
            <QrStatusBadge active={site.status === 'active'} label={site.status} />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {variant === 'withQr' ? (
            <>
              <Button asChild variant="outline" size="sm">
                <a href={qrImageUrl} target="_blank" rel="noreferrer">
                  View QR
                </a>
              </Button>
              <Button variant="outline" size="sm" onClick={() => onPrint(site)}>
                <IconMapper name="Printer" size={14} className="mr-1" />
                Print
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <a href={qrImageUrl} target="_blank" rel="noreferrer" title="Generate this site's QR code">
                Generate
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
