import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import RosterOffDayFields from './RosterOffDayFields';
import { EMPTY_OFF_DAY_FORM, blankOffDayForm } from '../rosterForm';
import type { RosterGuard, RosterOffDayFormValues } from '../rosterTypes';

// ===================================================================
// Add off day dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Recording a guard's off-day from the calendar. The old body declared this
// below the page's default export, on the legacy `@/Components/Modal` shell
// rather than the shared `Dialog` - a design-contract 8.14 violation, since the
// shell owns the width, the surface, the radius, the elevation and the 90vh
// scroll ceiling - and it posted through the global route helper (core 5.1).
//
// Both are fixed: it mounts on `Dialog`/`DialogContent`/`DialogBody`, and it
// posts through `rosterRoutes.offDaysStore()`.
// ===================================================================

export interface AddOffDayDialogProps {
  open: boolean;
  guards: RosterGuard[];
  /** Dismiss without recording anything. */
  onClose: () => void;
  /** A write succeeded; the calendar should reload. */
  onSaved: () => void;
}

export default function AddOffDayDialog({ open, guards, onClose, onSaved }: AddOffDayDialogProps) {
  const form = useForm<RosterOffDayFormValues>({ ...EMPTY_OFF_DAY_FORM });
  const { setData, post, processing, reset } = form;

  // Each opening starts from a clean form, with the guard list's first entry
  // preselected so the common case is one date away from done.
  useEffect(() => {
    if (!open) return;
    setData(blankOffDayForm(guards));
  }, [guards, open, setData]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    post(rosterRoutes.offDaysStore(), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Add off day</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody>
            <RosterOffDayFields form={form} guards={guards} idPrefix="off-day-add" />
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
