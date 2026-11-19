import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import useToast from '@/Components/ui/use-toast';
import { rosterRoutes } from '../rosterRoutes';
import { emptyQuickEntryForm } from '../quickEntryForm';
import QuickEntryModeTabs from './QuickEntryModeTabs';
import QuickEntryKindToggle from './QuickEntryKindToggle';
import QuickEntrySingleFields from './QuickEntrySingleFields';
import QuickEntryGuardPicker from './QuickEntryGuardPicker';
import QuickEntryDayPicker from './QuickEntryDayPicker';
import QuickEntryWorkFields from './QuickEntryWorkFields';
import QuickEntryNotesField from './QuickEntryNotesField';
import { buildBulkEntryPayload, buildSingleEntryPayload, missingQuickEntrySelection } from './quickEntrySubmit';
import type { RosterQuickEntryDialogProps, RosterQuickEntryFormValues, RosterQuickEntryMode } from '../quickEntryTypes';

// ===================================================================
// Quick roster entry dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// The manual entry form, shared by the monthly roster page and the weekly
// planner. What the old 557-line `ManualRosterEntryModal` did:
//
//  1. It mounted on the legacy `@/Components/Modal` shell, so it did not get
//     the shared panel's width scale, surface, radius or scroll ceiling - a
//     design-contract 8.14 violation. It is a `Dialog` now.
//  2. It posted two raw `route(` calls, one per tab. Both go through
//     `rosterRoutes` (core 5.1, contract 8.11).
//  3. It built every date with `toISOString()`, which is UTC, so the prefilled
//     date and all seven day buttons were labelled with the neighbouring day
//     for a viewer away from Greenwich - and the labels sat one weekday early
//     on top of that. `quickEntryForm.ts` formats and labels locally now.
//  4. It kept two forms and two selection states (indices, guard ids) beside
//     the form, and re-synced `entry_type` into the form from a third piece of
//     state in an effect. There is one form, held here, and every control below
//     writes into it directly.
//
// Every field, picker and tab is its own component beside this one; the shell's
// job is the form, the submit and the dialog chrome.
// ===================================================================

const ID_PREFIX = 'quick-entry';

export default function QuickEntryDialog({
  open,
  guards,
  sites,
  onClose,
  onSaved,
  initialDate,
  initialGuardId,
  weekStart,
}: RosterQuickEntryDialogProps) {
  const { toast } = useToast();
  const [mode, setMode] = useState<RosterQuickEntryMode>('single');
  const form = useForm<RosterQuickEntryFormValues>(emptyQuickEntryForm(initialDate, initialGuardId));
  const { data, setData, errors, processing } = form;

  // Each opening starts from a clean single-tab form, so a cancelled bulk
  // selection never leaks into the next entry and the preselected day and guard
  // the caller asked for are the ones on screen.
  useEffect(() => {
    if (!open) return;
    setMode('single');
    setData(emptyQuickEntryForm(initialDate, initialGuardId));
    form.clearErrors();
    // `form` is rebuilt on every render by `useForm`; the identity-stable
    // members it exposes are what this effect depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialDate, initialGuardId, setData]);

  // The day picker's "Default" shortcut speaks for one guard - a guard's standing
  // off day - so with two or more guards ticked there is no single day to offer,
  // and it only appears for a one-guard selection.
  const selectedGuard =
    data.guard_ids.length === 1 ? guards.find((guard) => guard.id === data.guard_ids[0]) : undefined;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const missing = missingQuickEntrySelection(mode, data);
    if (missing) {
      toast({ title: missing, variant: 'destructive' });
      return;
    }

    // One form, two payloads: the endpoint each tab posts to validates a
    // different pair of keys, so the transform is chosen with the mode.
    form.transform((values) =>
      mode === 'single' ? buildSingleEntryPayload(values) : buildBulkEntryPayload(values),
    );

    form.post(mode === 'single' ? rosterRoutes.manualEntry() : rosterRoutes.manualEntryBulk(), {
      preserveScroll: true,
      onSuccess: () => {
        toast({ title: mode === 'single' ? 'Roster entry saved' : 'Bulk roster entries saved' });
        form.reset();
        onSaved();
      },
      onError: (formErrors) => {
        const first = Object.values(formErrors).find((message) => Boolean(message));
        toast({ title: first ?? 'Could not save the entry', variant: 'destructive' });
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
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Manual roster entry</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <QuickEntryModeTabs mode={mode} onChange={setMode} />

            {mode === 'single' ? (
              <QuickEntrySingleFields form={form} guards={guards} idPrefix={ID_PREFIX} />
            ) : (
              <>
                <QuickEntryGuardPicker form={form} guards={guards} idPrefix={ID_PREFIX} />
                <QuickEntryDayPicker
                  form={form}
                  weekStart={weekStart}
                  defaultOffDay={selectedGuard?.default_off_day}
                  idPrefix={ID_PREFIX}
                />
              </>
            )}

            <QuickEntryKindToggle
              kind={data.entry_type}
              onChange={(kind) => setData('entry_type', kind)}
              idPrefix={ID_PREFIX}
            />

            {data.entry_type === 'work' ? <QuickEntryWorkFields form={form} sites={sites} /> : null}

            <QuickEntryNotesField form={form} idPrefix={ID_PREFIX} />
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
