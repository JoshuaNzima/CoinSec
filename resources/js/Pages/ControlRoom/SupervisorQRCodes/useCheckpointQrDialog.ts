import { useCallback, useState } from 'react';
import { openCheckpointQrPrint } from './qrCodeWindows';
import type { CheckpointQrTarget } from '../Checkpoints/checkpointTypes';
import type { QrCheckpoint } from './qrCodeTypes';

// ===================================================================
// Checkpoint QR dialog controller (master Wave 3.1, Control Room cluster)
// ===================================================================
// Which checkpoint's QR is open, and the two print handlers that go with it.
// The page held this inline and routed both prints through its own
// `window.open` calls; they go through `qrCodeWindows` now, and the dialog
// itself is the checkpoints cluster's `CheckpointQrDialog` rather than a second
// copy of it (standard S8).
// ===================================================================

export interface CheckpointQrDialogControls {
  /** Whether the dialog is showing. */
  open: boolean;
  /** The checkpoint whose QR is shown, or null while the dialog is closed. */
  checkpoint: QrCheckpoint | null;
  openDialog: (checkpoint: QrCheckpoint) => void;
  closeDialog: () => void;
  /**
   * The print handlers take the dialog's own target, not this page's wider
   * `QrCheckpoint`: the shared dialog calls them with whatever it renders, and
   * a handler typed to the narrower row would not accept it.
   */
  printPortrait: (checkpoint: CheckpointQrTarget) => void;
  printLandscape: (checkpoint: CheckpointQrTarget) => void;
}

export function useCheckpointQrDialog(): CheckpointQrDialogControls {
  const [open, setOpen] = useState(false);
  const [checkpoint, setCheckpoint] = useState<QrCheckpoint | null>(null);

  const openDialog = useCallback((next: QrCheckpoint) => {
    setCheckpoint(next);
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setOpen(false);
    setCheckpoint(null);
  }, []);

  const printPortrait = useCallback((target: CheckpointQrTarget) => {
    openCheckpointQrPrint(target.id, 'portrait');
  }, []);

  const printLandscape = useCallback((target: CheckpointQrTarget) => {
    openCheckpointQrPrint(target.id, 'landscape');
  }, []);

  return { open, checkpoint, openDialog, closeDialog, printPortrait, printLandscape };
}
