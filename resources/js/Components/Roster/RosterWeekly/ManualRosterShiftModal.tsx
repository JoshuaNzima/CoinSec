import React, { useEffect, useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { ConfirmDialog } from '@/Components/ui/ConfirmDialog';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import useToast from '@/Components/ui/use-toast';
import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import { weeklyShiftTimeDefaults } from '@/Components/Roster/weeklyShiftDefaults';
import ManualShiftFields, { type ManualShiftFormValues } from './ManualShiftFields';
import type { WeeklyShiftType, WeeklySite } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Manual roster shift dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Writes a real shift immediately, unlike the planner's other dialogs which
// stage a draft: `upsertManualShift` creates or amends one, `deleteManualShift`
// removes it. The cell that opened it says where it lands and when.
//
// What the old body did, and what is gone:
//
//  1. It mounted the legacy `@/Components/Modal` shell (design contract 8.14).
//     It is a `Dialog` now.
//  2. It posted two raw `route(` calls (core 5.1, contract 8.11). Both resolve
//     through `rosterRoutes`.
//  3. It asked a browser `confirm()` before deleting, which the design contract
//     bans in favour of a dialog that names the object (7.2.4/7.2.5). The shared
//     `ConfirmDialog` does that, and its destructive button is not the form's
//     submit, so a stray Enter cannot delete a shift.
//  4. Its three selects carried `as any`, because the form held
//     `number | string` for ids it only ever set to `number | ''`. The fields -
//     and that shape - are `ManualShiftFields.tsx`.
// ===================================================================

export interface ManualRosterShiftModalProps {
  open: boolean;
  onClose: () => void;
  guardId?: number;
  date?: string;
  sites: WeeklySite[];
  /** The planner's selected shift type, which pre-fills the two times. */
  shiftType: WeeklyShiftType;
  /** The site the day already holds. */
  initialSiteId?: number;
  /** The shift being amended, when the day already has one. */
  shiftId?: number;
  onSaved: () => void;
  onDeleted: () => void;
}

export default function ManualRosterShiftModal({
  open,
  onClose,
  guardId,
  date,
  sites,
  shiftType,
  initialSiteId,
  shiftId,
  onSaved,
  onDeleted,
}: ManualRosterShiftModalProps) {
  const { toast } = useToast();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const form = useForm<ManualShiftFormValues>({
    shift_id: shiftId ?? '',
    guard_id: guardId ?? '',
    client_site_id: initialSiteId ?? '',
    date: date ?? '',
    shift_type: shiftType,
    start_time: weeklyShiftTimeDefaults(shiftType).start_time,
    end_time: weeklyShiftTimeDefaults(shiftType).end_time,
    notes: '',
  });
  // `setData` is a `useCallback` inside Inertia's `useForm`, so depending on it
  // (rather than on the form object, which is rebuilt every render) is what
  // keeps this reset from firing on every render.
  const { setData } = form;

  useEffect(() => {
    if (!open) return;
    const times = weeklyShiftTimeDefaults(shiftType);
    setData({
      shift_id: shiftId ?? '',
      guard_id: guardId ?? '',
      client_site_id: initialSiteId ?? '',
      date: date ?? '',
      shift_type: shiftType,
      start_time: times.start_time,
      end_time: times.end_time,
      notes: '',
    });
    setConfirmingDelete(false);
  }, [date, guardId, initialSiteId, open, setData, shiftId, shiftType]);

  const ready = form.data.guard_id !== '' && form.data.client_site_id !== '' && form.data.date !== '';

  const reportError = (errors: Record<string, string>, fallback: string) => {
    const first = Object.values(errors).find((message) => Boolean(message));
    toast({ title: first ?? fallback, variant: 'destructive' });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!ready) {
      toast({ title: 'Missing fields', description: 'Select a date and a site.', variant: 'destructive' });
      return;
    }

    form.post(rosterRoutes.manualShiftsUpsert(), {
      preserveScroll: true,
      onSuccess: () => {
        form.reset();
        onSaved();
      },
      onError: (errors) => reportError(errors, 'Could not save the shift'),
    });
  };

  const handleDelete = () => {
    if (!shiftId) return;

    router.post(
      rosterRoutes.manualShiftsDelete(),
      { shift_id: shiftId },
      {
        preserveScroll: true,
        onSuccess: () => {
          setConfirmingDelete(false);
          form.reset();
          onDeleted();
        },
        onError: (errors) => reportError(errors, 'Failed to delete'),
      },
    );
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
            <DialogTitle>Manual roster shift</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <DialogBody className="grid gap-4">
              <ManualShiftFields form={form} sites={sites} />
            </DialogBody>

            <DialogFooter>
              {shiftId ? (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={form.processing}
                >
                  Delete
                </Button>
              ) : null}
              <Button type="button" variant="outline" onClick={onClose} disabled={form.processing}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.processing || !ready}>
                {form.processing ? 'Saving...' : 'Save shift'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        title="Delete this manual roster shift?"
        description="The shift is removed from this guard's day. This cannot be undone."
        confirmLabel="Delete shift"
        processing={form.processing}
        onConfirm={handleDelete}
      />
    </>
  );
}
