import React from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import { checkpointRoutes } from '../checkpointRoutes';
import type { CheckpointQrTarget } from '../checkpointTypes';

export interface CheckpointQrDialogProps {
  open: boolean;
  /** The checkpoint whose QR is shown, or null while the dialog is closed. */
  checkpoint: CheckpointQrTarget | null;
  onPrintPortrait: (checkpoint: CheckpointQrTarget) => void;
  onPrintLandscape: (checkpoint: CheckpointQrTarget) => void;
  onClose: () => void;
}

/**
 * The QR view dialog: the checkpoint's generated QR image, its code, and the
 * two print buttons.
 *
 * The image is served straight from the controller's `qr` route, which overlays
 * the Coin logo server-side, so the dialog only points at it.
 *
 * It takes a `CheckpointQrTarget` - the three fields it reads - rather than a
 * full `CheckpointRow`, because the QR code management page renders the same
 * dialog over a narrower row its own controller sends. `CheckpointRow`
 * satisfies the target, so the checkpoints page passes its rows unchanged.
 */
export default function CheckpointQrDialog({
  open,
  checkpoint,
  onPrintPortrait,
  onPrintLandscape,
  onClose,
}: CheckpointQrDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{checkpoint ? `${checkpoint.name} - QR Code` : 'QR Code'}</DialogTitle>
        </DialogHeader>
        <DialogBody className="text-center">
          {checkpoint && (
            <>
              <img
                src={checkpointRoutes.qr(checkpoint.id)}
                alt={`${checkpoint.name} QR`}
                className="mx-auto h-auto max-w-full"
              />
              <div className="mt-3 font-mono text-xs text-coin-600 dark:text-coin-400">{checkpoint.code}</div>
            </>
          )}
        </DialogBody>
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          {checkpoint && (
            <>
              <Button variant="outline" onClick={() => onPrintPortrait(checkpoint)} className="w-full gap-1 sm:w-auto">
                <IconMapper name="Printer" size={14} /> Print Portrait
              </Button>
              <Button
                variant="outline"
                onClick={() => onPrintLandscape(checkpoint)}
                className="w-full gap-1 sm:w-auto"
              >
                <IconMapper name="Printer" size={14} /> Print Landscape
              </Button>
            </>
          )}
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
