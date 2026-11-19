import { useCallback, useState } from 'react';
import type { CheckpointRow } from './checkpointTypes';

// ===================================================================
// Checkpoint dialog controller (master Wave 3.1, Control Room cluster)
// ===================================================================
// The five pieces of state the page used to own inline - which of its four
// dialogs is open, and which checkpoint each of the edit, delete and QR dialogs
// targets - together with the handlers that open and close them. Lifting them
// here is the last thing that keeps the page itself a shell of section
// components; the page passes its form hook in and reads the open flags out.
// ===================================================================

/** The subset of the form hook this controller drives. */
export interface CheckpointFormControls {
  /** Seed the edit form from a checkpoint before its dialog opens. */
  prepareEdit: (checkpoint: CheckpointRow) => void;
  submitAdd: (onSuccess: () => void) => void;
  submitEdit: (id: number, onSuccess: () => void) => void;
  removeCheckpoint: (id: number, onSuccess: () => void) => void;
}

export interface CheckpointDialogController {
  addOpen: boolean;
  openAdd: () => void;
  closeAdd: () => void;
  submitAdd: () => void;

  editOpen: boolean;
  /** The checkpoint being edited, or null when the dialog is closed. */
  editing: CheckpointRow | null;
  openEdit: (checkpoint: CheckpointRow) => void;
  closeEdit: () => void;
  submitEdit: () => void;

  deleteOpen: boolean;
  /** The checkpoint being deleted, or null when the dialog is closed. */
  deleting: CheckpointRow | null;
  openDelete: (checkpoint: CheckpointRow) => void;
  closeDelete: () => void;
  confirmDelete: () => void;

  qrOpen: boolean;
  /** The checkpoint whose QR is shown, or null when the dialog is closed. */
  qrCheckpoint: CheckpointRow | null;
  openQr: (checkpoint: CheckpointRow) => void;
  closeQr: () => void;
}

/**
 * Open/close state for the create, edit, delete and QR dialogs.
 *
 * Each dialog closes itself on success: the handlers passed to the form hook as
 * `onSuccess` are the same `close...` callbacks returned here, so a rejected
 * save leaves the dialog open and a successful save shuts it.
 */
export function useCheckpointDialogs(forms: CheckpointFormControls): CheckpointDialogController {
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<CheckpointRow | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState<CheckpointRow | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrCheckpoint, setQrCheckpoint] = useState<CheckpointRow | null>(null);

  const openAdd = useCallback(() => setAddOpen(true), []);
  const closeAdd = useCallback(() => setAddOpen(false), []);
  const submitAdd = useCallback(() => forms.submitAdd(closeAdd), [forms, closeAdd]);

  const closeEdit = useCallback(() => {
    setEditOpen(false);
    setEditing(null);
  }, []);
  const openEdit = useCallback(
    (checkpoint: CheckpointRow) => {
      forms.prepareEdit(checkpoint);
      setEditing(checkpoint);
      setEditOpen(true);
    },
    [forms],
  );
  const submitEdit = useCallback(() => {
    if (!editing) return;
    forms.submitEdit(editing.id, closeEdit);
  }, [forms, editing, closeEdit]);

  const closeDelete = useCallback(() => {
    setDeleteOpen(false);
    setDeleting(null);
  }, []);
  const openDelete = useCallback((checkpoint: CheckpointRow) => {
    setDeleting(checkpoint);
    setDeleteOpen(true);
  }, []);
  const confirmDelete = useCallback(() => {
    if (!deleting) return;
    forms.removeCheckpoint(deleting.id, closeDelete);
  }, [forms, deleting, closeDelete]);

  const closeQr = useCallback(() => {
    setQrOpen(false);
    setQrCheckpoint(null);
  }, []);
  const openQr = useCallback((checkpoint: CheckpointRow) => {
    setQrCheckpoint(checkpoint);
    setQrOpen(true);
  }, []);

  return {
    addOpen,
    openAdd,
    closeAdd,
    submitAdd,
    editOpen,
    editing,
    openEdit,
    closeEdit,
    submitEdit,
    deleteOpen,
    deleting,
    openDelete,
    closeDelete,
    confirmDelete,
    qrOpen,
    qrCheckpoint,
    openQr,
    closeQr,
  };
}
