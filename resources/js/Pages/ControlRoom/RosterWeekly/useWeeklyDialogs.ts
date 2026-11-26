import { useCallback, useState } from 'react';
import useToast from '@/Components/ui/use-toast';
import type { WeeklyScope } from '@/Components/Roster/weeklyTypes';
import type { WeeklyCellTarget } from './weeklyGrid';

// ===================================================================
// Weekly planner dialog state (master Wave 3.1, Control Room cluster)
// ===================================================================
// Which dialog a tapped day cell opens, and the state each one holds. The page
// kept this as six `useState` calls and a fifty-line `openForCell` between its
// imports and its markup, which is where the routing rule - "an off day opens
// the off-day dialog, a manual shift opens the shift dialog, a locked week
// answers with a toast" - was hardest to read and easiest to get wrong.
//
// The rule is stated once, here, in the order the checks actually run:
//
//  1. An off day is the off-day dialog, and a locked plan refuses it.
//  2. A manual shift (`source === 'shift'`) is the shift dialog, locked or not:
//     the operator must still be able to amend what is already there.
//  3. Anything else on a locked plan is refused.
//  4. A reliever picks a site; everyone else is assigned one.
// ===================================================================

/** The one state each modal is mounted from - closed, or open on a cell. */
export interface WeeklyDialogTarget {
  open: boolean;
  guardId?: number;
  date?: string;
  siteId?: number;
  shiftId?: number;
}

export interface WeeklyDialogsState {
  offModal: WeeklyDialogTarget;
  assignModal: WeeklyDialogTarget;
  manualModal: WeeklyDialogTarget;
  reliefModal: WeeklyDialogTarget;
  /** The scope whose selected guards a bulk off-day would cover. */
  bulkOffScope: WeeklyScope | null;
  /** The selected permanent or standby guards to assign in one operation. */
  bulkAssignScope: 'permanent' | 'standby' | null;
  /** The reliever whose whole week the bulk site dialog would set. */
  bulkReliefGuardId: number | null;
  /** The quick-entry dialog's own switch. */
  manualEntryOpen: boolean;
  setManualEntryOpen: (open: boolean) => void;
  setBulkOffScope: (scope: WeeklyScope | null) => void;
  setBulkAssignScope: (scope: 'permanent' | 'standby' | null) => void;
  setBulkReliefGuardId: (guardId: number | null) => void;
  closeOff: () => void;
  closeAssign: () => void;
  closeManual: () => void;
  closeRelief: () => void;
  /** Route a tapped day cell to the dialog that can change it. */
  openForCell: (target: WeeklyCellTarget) => void;
}

const CLOSED: WeeklyDialogTarget = { open: false };

export function useWeeklyDialogs(planLocked: boolean): WeeklyDialogsState {
  const { toast } = useToast();

  const [offModal, setOffModal] = useState<WeeklyDialogTarget>(CLOSED);
  const [assignModal, setAssignModal] = useState<WeeklyDialogTarget>(CLOSED);
  const [manualModal, setManualModal] = useState<WeeklyDialogTarget>(CLOSED);
  const [reliefModal, setReliefModal] = useState<WeeklyDialogTarget>(CLOSED);
  const [bulkOffScope, setBulkOffScope] = useState<WeeklyScope | null>(null);
  const [bulkAssignScope, setBulkAssignScope] = useState<'permanent' | 'standby' | null>(null);
  const [bulkReliefGuardId, setBulkReliefGuardId] = useState<number | null>(null);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);

  const closeOff = useCallback(() => setOffModal(CLOSED), []);
  const closeAssign = useCallback(() => setAssignModal(CLOSED), []);
  const closeManual = useCallback(() => setManualModal(CLOSED), []);
  const closeRelief = useCallback(() => setReliefModal(CLOSED), []);

  const openForCell = useCallback(
    (target: WeeklyCellTarget) => {
      // A locked week answers a tap with the reason it did nothing.
      const refuse = () => toast({ title: 'Plan is published', description: 'This weekly plan is locked.' });

      if (target.off) {
        if (planLocked) {
          refuse();
          return;
        }
        setOffModal({ open: true, guardId: target.guardId, date: target.day });
        return;
      }

      if (target.source === 'shift') {
        setManualModal({
          open: true,
          guardId: target.guardId,
          date: target.day,
          siteId: target.site?.id,
          shiftId: target.shiftId,
        });
        return;
      }

      if (planLocked) {
        refuse();
        return;
      }

      if (target.isReliever) {
        setReliefModal({ open: true, guardId: target.guardId, date: target.day, siteId: target.site?.id });
        return;
      }

      setAssignModal({ open: true, guardId: target.guardId, date: target.day, siteId: target.site?.id });
    },
    [planLocked, toast],
  );

  return {
    offModal,
    assignModal,
    manualModal,
    reliefModal,
    bulkOffScope,
    bulkAssignScope,
    bulkReliefGuardId,
    manualEntryOpen,
    setManualEntryOpen,
    setBulkOffScope,
    setBulkAssignScope,
    setBulkReliefGuardId,
    closeOff,
    closeAssign,
    closeManual,
    closeRelief,
    openForCell,
  };
}
