import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import useToast from '@/Components/ui/use-toast';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import QuickEntryDialog from '@/Components/Roster/quickEntry/QuickEntryDialog';
import WeeklyPlannerHeader from '@/Components/Roster/WeeklyPlannerHeader';
import WeeklyPlannerFilters from '@/Components/Roster/WeeklyPlannerFilters';
import WeeklyScopeSections from './RosterWeekly/components/WeeklyScopeSections';
import WeeklyPlannerModals from './RosterWeekly/components/WeeklyPlannerModals';
import { useWeeklyFilters } from './RosterWeekly/useWeeklyFilters';
import { useWeeklyPlanner } from './RosterWeekly/useWeeklyPlanner';
import { useWeeklyDialogs } from './RosterWeekly/useWeeklyDialogs';
import type { WeeklyPageProps } from '@/Components/Roster/weeklyTypes';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Weekly roster planner (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is a shell: it reads its three props through a typed
// `usePage<WeeklyPageProps>()`, hands the week to three hooks, and composes one
// component per concern - filters, week body, dialogs. What the old body did
// instead:
//
//  1. It read its props through an unchecked cast (core 1.1, contract 8.9) and declared
//     twelve shapes inline below its imports. They live in
//     `Components/Roster/weeklyTypes.ts` now.
//  2. It called the route helper directly in four `fetch` bodies and carried its own copy of
//     the csrf-tag lookup, while the four responses were handled four different
//     ways - one toasted on `!res.ok`, one swallowed everything in a bare
//     `catch`, one assumed success. Both are `weeklyPlanApi.ts`.
//  3. Its grid was derived in two `useMemo` blocks and a `useCallback` closing
//     over eleven pieces of state, its cells were built inside the function that
//     also held six modal states, and those six dialogs were the last hundred
//     lines of JSX. Those are `weeklyGrid.ts`, `useWeeklyPlanner.ts`,
//     `useWeeklyPlanDraft.ts`, `useWeeklyDialogs.ts` and
//     `components/WeeklyScopeSections.tsx` / `components/WeeklyPlannerModals.tsx`.
//  4. `shortDayLabel` labelled each column from `new Date('Y-m-d')`, which is
//     UTC midnight, so every column read one weekday early away from Greenwich.
//     `weeklyDisplay.ts` parses the day in the viewer's own zone.
// ===================================================================

export default function RosterWeekly() {
  const { auth, initial_week_start, zones = [], supervisors = [] } = usePage<WeeklyPageProps>().props;

  const { toast } = useToast();
  const filters = useWeeklyFilters({ initialWeekStart: initial_week_start, supervisors });
  const planner = useWeeklyPlanner(filters);
  const dialogs = useWeeklyDialogs(planner.planLocked);

  return (
    <AuthenticatedLayout header="Weekly Planner" user={auth.user}>
      <Head title="Weekly Planner" />
      <PageContainer>
        <PageHeader title={"Weekly Planner"} />

      <div className="space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <WeeklyPlannerHeader
          weekStart={filters.weekStartYmd}
          assignedGuards={planner.guards.length}
          relievers={planner.relievers.length}
          planStatus={planner.plan?.status}
          planLocked={planner.planLocked}
          draftCount={planner.draftCount}
          savingDraft={planner.savingDraft}
          publishing={planner.publishing}
          onSaveDraft={planner.saveDraft}
          onPublish={planner.publishPlan}
        />

        <WeeklyPlannerFilters
          weekStart={filters.weekStartYmd}
          zoneId={filters.zoneId}
          supervisorId={filters.supervisorId}
          shiftType={filters.shiftType}
          shiftStartTime={filters.shiftStartTime}
          shiftEndTime={filters.shiftEndTime}
          filtersOpen={filters.filtersOpen}
          activeFilterCount={filters.activeFilterCount}
          zones={zones}
          supervisors={supervisors}
          planLocked={planner.planLocked}
          selectedSupervisorLabel={filters.selectedSupervisorLabel}
          onWeekStartChange={(value) => filters.setWeekStart(new Date(value))}
          onZoneChange={filters.setZoneId}
          onSupervisorChange={filters.setSupervisorId}
          onShiftTypeChange={filters.setShiftType}
          onShiftStartTimeChange={filters.setShiftStartTime}
          onShiftEndTimeChange={filters.setShiftEndTime}
          onToggleFilters={filters.toggleFilters}
          onApply={() => void planner.load()}
          onReset={() => {
            filters.resetFilters();
            void planner.load({ zoneId: '', supervisorId: '' });
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" onClick={() => dialogs.setManualEntryOpen(true)} className="gap-1">
            <IconMapper name="Zap" size={16} />
            Manual entry
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => dialogs.setBulkAssignScope('permanent')}
            disabled={!filters.supervisorId || planner.permanentSelectedIds.length === 0 || planner.planLocked}
            title={!filters.supervisorId ? 'Select a supervisor before assigning guards.' : undefined}
          >
            <IconMapper name="MapPin" size={14} className="mr-1.5" />
            Assign selected permanent ({planner.permanentSelectedIds.length})
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => dialogs.setBulkAssignScope('standby')}
            disabled={!filters.supervisorId || planner.standbySelectedIds.length === 0 || planner.planLocked}
            title={!filters.supervisorId ? 'Select a supervisor before assigning guards.' : undefined}
          >
            <IconMapper name="MapPin" size={14} className="mr-1.5" />
            Assign selected standby ({planner.standbySelectedIds.length})
          </Button>
          {filters.selectedSupervisorLabel ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                planner.planLocked
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              <IconMapper name={planner.planLocked ? 'Lock' : 'Edit3'} size={12} />
              {planner.planLocked ? 'Published' : 'Draft mode'}
            </span>
          ) : null}
        </div>

        <WeeklyScopeSections
          planner={planner}
          onCellClick={dialogs.openForCell}
          onBulkWeek={dialogs.setBulkReliefGuardId}
          onBulkOff={(scope) => {
            if (!planner.planLocked) {
              dialogs.setBulkOffScope(scope);
              return;
            }
            toast({ title: 'Plan is published', description: 'This weekly plan is locked.' });
          }}
        />

        <QuickEntryDialog
          open={dialogs.manualEntryOpen}
          guards={planner.guards}
          sites={planner.sites}
          weekStart={filters.weekStartYmd}
          onClose={() => dialogs.setManualEntryOpen(false)}
          onSaved={() => {
            dialogs.setManualEntryOpen(false);
            planner.reload();
          }}
        />
      </div>

      <WeeklyPlannerModals dialogs={dialogs} planner={planner} shiftType={filters.shiftType} />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
