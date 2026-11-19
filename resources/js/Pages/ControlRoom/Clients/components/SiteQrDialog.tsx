import React from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';

// ===================================================================
// Site QR dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// The site's QR PNG, shown on demand. The dialog was inline in the show page's
// body; it is lifted out here so the page composes it rather than declaring it
// (design contract 8.14). It is page-specific and under the extraction
// threshold, so it lives in the page's own folder beside the page - the one
// home rule, not a specific home (contract 7.2.1, Phase 4.4 exception).
// ===================================================================

export interface SiteQrDialogProps {
  open: boolean;
  /** The PNG the dialog shows; null until a site is picked. */
  qrUrl: string | null;
  /** The site's name, used in the title and the image's alt text. */
  siteName: string;
  onClose: () => void;
}

export default function SiteQrDialog({ open, qrUrl, siteName, onClose }: SiteQrDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle className="break-words">{siteName ? `${siteName} QR Code` : 'Site QR Code'}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-3">
          {qrUrl ? (
            <img src={qrUrl} alt={`${siteName || 'Site'} QR code`} className="mx-auto h-auto max-w-full" />
          ) : null}
          <div className="flex flex-col justify-end gap-2 sm:flex-row">
            {qrUrl ? (
              <Button asChild variant="outline" className="w-full sm:w-auto">
                <a href={qrUrl} download={`${siteName || 'site'}-qr.png`}>
                  Download PNG
                </a>
              </Button>
            ) : null}
            <Button variant="outline" className="w-full sm:w-auto" onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
