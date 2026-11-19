import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { ConfirmDialog } from '@/Components/ui/ConfirmDialog';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/Components/ui/dialog';
import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import RosterOffDayFields from './RosterOffDayFields';
import { EMPTY_OFF_DAY_FORM, offDayFormFromEvent } from '../rosterForm';
import type { RosterEvent, RosterGuard, RosterOffDayFormValues } from '../rosterTypes';

// ===================================================================
// Edit off day dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Amending or removing a guard's off-day from the calendar. Three defects in the
// old body are gone:
//
//  1. It mounted on the legacy `@/Components/Modal` shell rather than the shared
//     `Dialog` (design contract 7.2.1, banned 8.14).
//  2. Its submit and its delete both posted through the global route helper, and its
//     loader read four fields off the raw event object with no type (core 5.1).
//  3. Deletion asked `window.confirm` - a browser dialog outside the design
//     system, unstyleable and untranslatable - instead of the shared
//     `ConfirmDialog` (contract 7.2.4-7.2.5).
//
// The confirm is rendered *after* this dialog closes rather than on top of it:
// the two are the same component's state, so the destructive step is sequenced,
// which is what the page-level precedent in `Checkpoints/Index.tsx` does with
// two separate pieces of state. No second overlay ever stacks.
//
// The dialog is only ever handed an off-day event; a holiday has no form here,
// which is the third defect the old body had - it opened this same editable form
// for a holiday and every control in it then silently did nothing.
// ===================================================================

/** What a person should see in place of the record. */
function offDaySubject(event: RosterEvent | null, guards: RosterGuard[]): string {
  const namedGuard = guards.find((guard) => guard.id === event?.meta?.guard_id)?.name ?? event?.meta?.guard?.name;
  if (namedGuard) return namedGuard;
  // `title` arrives as "Off: <name>", which is still better than "this record".
  return event?.title?.replace(/^Off:\s*/, '') || 'this guard';
}

export interface EditOffDayDialogProps {
  open: boolean;
  /** The off-day event being amended. */
  event: RosterEvent | null;
  guards: RosterGuard[];
  /** Dismiss without changing anything. */
  onClose: () => void;
  /** A write succeeded; the calendar should reload. */
  onSaved: () => void;
}

export default function EditOffDayDialog({ open, event, guards, onClose, onSaved }: EditOffDayDialogProps) {
  const form = useForm<RosterOffDayFormValues>({ ...EMPTY_OFF_DAY_FORM });
  const { setData, put, delete: destroy, processing, reset } = form;
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open || !event || event.type !== 'off_day') return;
    setData(offDayFormFromEvent(event, guards));
  }, [event, guards, open, setData]);

  const subject = offDaySubject(event, guards);
  const offDayId = event?.type === 'off_day' ? event.entity_id : null;

  const handleSubmit = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    if (!offDayId) {
      onClose();
      return;
    }
    put(rosterRoutes.offDaysUpdate(offDayId), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  const handleDelete = () => {
    if (!offDayId) {
      setConfirmOpen(false);
      return;
    }
    destroy(rosterRoutes.offDaysDestroy(offDayId), {
      preserveScroll: true,
      onSuccess: () => {
        setConfirmOpen(false);
        reset();
        onSaved();
      },
      onFinish: () => setConfirmOpen(false),
    });
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      >
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Edit off day</DialogTitle>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subject}</p>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <DialogBody>
              <RosterOffDayFields form={form} guards={guards} idPrefix="off-day-edit" />
            </DialogBody>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={processing || !offDayId}
                onClick={() => {
                  onClose();
                  setConfirmOpen(true);
                }}
              >
                Delete
              </Button>
              <Button type="submit" disabled={processing || !offDayId}>
                {processing ? 'Saving...' : 'Save'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Remove the off day for ${subject}?`}
        description="The guard becomes available for assignment on those days again. This cannot be undone."
        confirmLabel="Remove off day"
        processing={processing}
        onConfirm={handleDelete}
      />
    </>
  );
}
