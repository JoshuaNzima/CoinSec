import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';

/**
 * A confirm step for a destructive action (design contract 7.2.4 / 7.2.5).
 *
 * The contract requires the dialog to name the object it acts on rather than
 * saying "Are you sure?", and requires the destructive button not to be the
 * form's implicit submit so a stray Enter cannot delete anything. Both are
 * encoded here so callers cannot get them wrong.
 */
interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Names the object being acted on, e.g. `Delete lead "Acme Ltd"?` */
  title: string;
  /** One line describing the consequence, kept factual. */
  description: string;
  /** Label for the destructive button, e.g. `Delete lead`. */
  confirmLabel: string;
  /** Label for the dismiss button. Defaults to `Cancel`. */
  cancelLabel?: string;
  /**
   * Styling for the confirm button. `destructive` is the default because most
   * confirm steps are deletions; a confirm step that creates or converts
   * something passes `default`.
   */
  confirmVariant?: 'default' | 'destructive';
  /** True while the mutation is in flight - disables both buttons. */
  processing?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  confirmVariant = 'destructive',
  processing = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="TriangleAlert" size={20} className="text-red-600 dark:text-red-400" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="text-sm text-gray-600 dark:text-gray-300">{description}</DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={confirmVariant} onClick={onConfirm} disabled={processing}>
            {processing ? 'Working...' : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ConfirmDialog;
