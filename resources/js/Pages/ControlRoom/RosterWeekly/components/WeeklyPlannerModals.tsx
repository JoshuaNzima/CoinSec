import React from 'react';
import AddOffDayModal from '@/Components/Roster/RosterWeekly/AddOffDayModal';
import AssignGuardSiteModal from '@/Components/Roster/RosterWeekly/AssignGuardSiteModal';
import AssignReliefModal from '@/Components/Roster/RosterWeekly/AssignReliefModal';
import BulkOffModal from '@/Components/Roster/RosterWeekly/BulkOffModal';
import BulkReliefModal from '@/Components/Roster/RosterWeekly/BulkReliefModal';
import ManualRosterShiftModal from '@/Components/Roster/RosterWeekly/ManualRosterShiftModal';
import BulkAssignModal from './BulkAssignModal';
import type { WeeklyShiftType, WeeklySite } from '@/Components/Roster/weeklyTypes';
import type { WeeklyPlannerState } from '../useWeeklyPlanner';
import type { WeeklyDialogsState } from '../useWeeklyDialogs';

// ===================================================================
// The planner's six dialogs (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every modal the week can open, mounted once. They were the last ~110 lines of
// `RosterWeekly.tsx`, which meant the page ended in six blocks of props that
// each had to read the planner, the dialog state and the filter shift type to
// work out what they were for.
//
// The distinction the six carry is worth stating: four of them *stage* a change
// into the planner's draft (`onStage`), and two - the manual shift and the
// quick-entry dialog - write immediately and reload. That is why only those two
// call `planner.reload()`.
// ===================================================================

export interface WeeklyPlannerModalsProps {
  dialogs: WeeklyDialogsState;
  planner: WeeklyPlannerState;
  /** The shift type the filter bar has selected, which the shift dialog pre-fills. */
  shiftType: WeeklyShiftType;
}

export default function WeeklyPlannerModals({ dialogs, planner, shiftType }: WeeklyPlannerModalsProps) {
  const siteMapForGuard = (guardId: number | null): Record<string, WeeklySite | null> =>
    guardId ? (planner.planned.sites[guardId] ?? {}) : {};

  const bulkOffGuardIds = dialogs.bulkOffScope === 'standby' ? planner.standbySelectedIds : planner.permanentSelectedIds;
  const bulkAssignGuardIds =
    dialogs.bulkAssignScope === 'standby' ? planner.standbySelectedIds : planner.permanentSelectedIds;

  return (
    <>
      <BulkAssignModal
        open={dialogs.bulkAssignScope !== null}
        onClose={() => dialogs.setBulkAssignScope(null)}
        guardIds={bulkAssignGuardIds}
        days={planner.days}
        sites={planner.sites}
        onStage={(entries) => entries.forEach(planner.stageDraftEntry)}
        onSaved={() => {
          dialogs.setBulkAssignScope(null);
          if (dialogs.bulkAssignScope) planner.clearSelection(dialogs.bulkAssignScope);
        }}
      />

      <AddOffDayModal
        open={dialogs.offModal.open}
        onClose={dialogs.closeOff}
        guardId={dialogs.offModal.guardId}
        date={dialogs.offModal.date}
        planLocked={planner.planLocked}
        onStage={planner.stageDraftEntry}
        onSaved={dialogs.closeOff}
      />

      <BulkOffModal
        open={dialogs.bulkOffScope !== null}
        onClose={() => dialogs.setBulkOffScope(null)}
        guardIds={bulkOffGuardIds}
        days={planner.days}
        planLocked={planner.planLocked}
        onStage={(entries) => entries.forEach(planner.stageDraftEntry)}
        onSaved={() => {
          dialogs.setBulkOffScope(null);
          planner.clearSelection('permanent');
          planner.clearSelection('standby');
        }}
      />

      <AssignGuardSiteModal
        open={dialogs.assignModal.open}
        onClose={dialogs.closeAssign}
        guardId={dialogs.assignModal.guardId}
        date={dialogs.assignModal.date}
        initialSiteId={dialogs.assignModal.siteId}
        sites={planner.sites}
        planLocked={planner.planLocked}
        onStage={planner.stageDraftEntry}
        onSaved={dialogs.closeAssign}
      />

      <ManualRosterShiftModal
        open={dialogs.manualModal.open}
        onClose={dialogs.closeManual}
        guardId={dialogs.manualModal.guardId}
        date={dialogs.manualModal.date}
        sites={planner.sites}
        shiftType={shiftType}
        initialSiteId={dialogs.manualModal.siteId}
        shiftId={dialogs.manualModal.shiftId}
        onSaved={() => {
          dialogs.closeManual();
          planner.reload();
        }}
        onDeleted={() => {
          dialogs.closeManual();
          planner.reload();
        }}
      />

      <AssignReliefModal
        open={dialogs.reliefModal.open}
        onClose={dialogs.closeRelief}
        guardId={dialogs.reliefModal.guardId}
        date={dialogs.reliefModal.date}
        initialSiteId={dialogs.reliefModal.siteId}
        sites={planner.sites}
        planLocked={planner.planLocked}
        onStage={planner.stageDraftEntry}
        onSaved={dialogs.closeRelief}
      />

      <BulkReliefModal
        open={dialogs.bulkReliefGuardId !== null}
        onClose={() => dialogs.setBulkReliefGuardId(null)}
        guardId={dialogs.bulkReliefGuardId ?? undefined}
        days={planner.days}
        initialMap={siteMapForGuard(dialogs.bulkReliefGuardId)}
        sites={planner.sites}
        activeSites={planner.data?.active_sites ?? []}
        planLocked={planner.planLocked}
        onStage={(entries) => entries.forEach(planner.stageDraftEntry)}
        onSaved={() => dialogs.setBulkReliefGuardId(null)}
      />
    </>
  );
}
