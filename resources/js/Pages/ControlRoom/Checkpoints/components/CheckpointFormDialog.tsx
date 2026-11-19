import React from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import CheckpointFormFields from './CheckpointFormFields';
import type { CheckpointFormBinding, CheckpointSiteOption } from '../checkpointTypes';

/** The dialog title and submit label per mode. */
const MODE_COPY = {
  create: { title: 'Add Checkpoint', submit: 'Create Checkpoint', pending: 'Creating...' },
  edit: { title: 'Edit Checkpoint', submit: 'Update Checkpoint', pending: 'Updating...' },
} as const;

export interface CheckpointFormDialogProps {
  open: boolean;
  mode: 'create' | 'edit';
  /** The form this dialog edits - the create form or the edit form. */
  form: CheckpointFormBinding;
  sites: CheckpointSiteOption[];
  /** True while the form's request is in flight; disables the submit button. */
  pending: boolean;
  /** The action's error message, if the last submit failed. */
  error?: string;
  geoLoading: boolean;
  geoError: string | null;
  onUseCurrentLocation: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

/**
 * The create / edit checkpoint dialog.
 *
 * One component for both modes: the only differences are the title, the submit
 * label and a placeholder, so the page mounts it twice with a different form
 * rather than carrying two near-identical dialogs. The dialog stays open on a
 * validation error - the page's form hook only closes it on success - so the
 * message in `error` is preserved instead of being thrown away.
 */
export default function CheckpointFormDialog({
  open,
  mode,
  form,
  sites,
  pending,
  error,
  geoLoading,
  geoError,
  onUseCurrentLocation,
  onSubmit,
  onClose,
}: CheckpointFormDialogProps) {
  const copy = MODE_COPY[mode];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {error && (
            <div className="rounded bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <CheckpointFormFields
            form={form}
            sites={sites}
            mode={mode}
            geoLoading={geoLoading}
            geoError={geoError}
            onUseCurrentLocation={onUseCurrentLocation}
          />
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={pending}>
            {pending ? copy.pending : copy.submit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
