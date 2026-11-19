import { useCallback, useState } from 'react';
import { clientRoutes } from './clientRoutes';
import type { ClientQrLayout } from './clientRoutes';
import type { ClientSiteRow } from './clientTypes';

// ===================================================================
// Client site QR state (master Wave 3.1, Control Room cluster)
// ===================================================================
// The QR view dialog and its three actions - view, download, print in either
// layout. They used to sit inline in the show page's body, each spelling its
// own route lookup; they now resolve through `clientRoutes`, so a renamed
// route degrades to the '#' `safeRoute` returns rather than throwing.
// ===================================================================

export interface ClientQrController {
  open: boolean;
  /** The PNG the dialog is showing, null until a site is picked. */
  qrUrl: string | null;
  /** The name the dialog titles itself with. */
  siteName: string;
  /** Show a site's QR PNG in the dialog. */
  view: (site: ClientSiteRow) => void;
  /** Save a site's QR PNG to disk. */
  download: (site: ClientSiteRow) => void;
  /** Open a site's printable QR sheet in a new tab. */
  print: (site: ClientSiteRow, layout: ClientQrLayout) => void;
  close: () => void;
}

const PRINT_WINDOW_PORTRAIT = 'width=600,height=800';
const PRINT_WINDOW_LANDSCAPE = 'width=900,height=700';

export function useClientQr(): ClientQrController {
  const [open, setOpen] = useState(false);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [siteName, setSiteName] = useState('');

  const view = useCallback((site: ClientSiteRow) => {
    setQrUrl(clientRoutes.siteQr(site.id));
    setSiteName(site.name);
    setOpen(true);
  }, []);

  const download = useCallback((site: ClientSiteRow) => {
    const url = clientRoutes.siteQr(site.id);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${site.name || 'site'}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const print = useCallback((site: ClientSiteRow, layout: ClientQrLayout) => {
    const url = clientRoutes.siteQrPrint(site.id, layout);
    const features = layout === 'landscape' ? PRINT_WINDOW_LANDSCAPE : PRINT_WINDOW_PORTRAIT;
    window.open(url, '_blank', features);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  return { open, qrUrl, siteName, view, download, print, close };
}
