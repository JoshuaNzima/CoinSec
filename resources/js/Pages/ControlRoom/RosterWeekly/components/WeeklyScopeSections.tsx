import React from 'react';
import EmptyState from '@/Components/ui/empty-state';
import WeeklyRosterSection from '@/Components/Roster/WeeklyRosterSection';
import { buildWeeklyRows, type WeeklyCellTarget } from '../weeklyGrid';
import { WEEKLY_SECTION_COPY } from '../weeklyDisplay';
import type { WeeklyScope } from '@/Components/Roster/weeklyTypes';
import type { WeeklyPlannerState } from '../useWeeklyPlanner';

// ===================================================================
// The week's three sections (master Wave 3.1, Control Room cluster)
// ===================================================================
// Assigned guards, standby guards and relievers, over the loading and empty
// states that belong to them. The page built all three inline from a
// `sectionRows(scope)` helper that closed over eleven pieces of planner state,
// so a change to how one section derived its rows could only be read against
// the whole page.
//
// The `scope` argument is what distinguishes them, and it is the same argument
// the row builder takes: permanent and standby share every rule but their guard
// list and their selection; a reliever has no off-day and no bulk off-day, which
// is why it is the one section rendered without a `bulkAction`.
// ===================================================================

export interface WeeklyScopeSectionsProps {
  planner: WeeklyPlannerState;
  /** Route a tapped cell to the dialog that can change it. */
  onCellClick: (target: WeeklyCellTarget) => void;
  /** Open the week-long site dialog for one reliever. */
  onBulkWeek: (guardId: number) => void;
  /** Open the bulk off-day dialog over one scope's selected guards. */
  onBulkOff: (scope: 'permanent' | 'standby') => void;
}

export default function WeeklyScopeSections({
  planner,
  onCellClick,
  onBulkWeek,
  onBulkOff,
}: WeeklyScopeSectionsProps) {
  const sectionRows = (scope: WeeklyScope) =>
    buildWeeklyRows({
      scope,
      guards: scope === 'reliever' ? planner.relievers : planner.guards,
      days: planner.days,
      today: planner.data?.today,
      planned: planner.planned,
      coveringRelievers: planner.relievers,
      selectedIds: new Set(scope === 'standby' ? planner.standbySelectedIds : planner.permanentSelectedIds),
      onSelectToggle: (guardId) =>
        planner.toggleGuardSelection(scope === 'standby' ? 'standby' : 'permanent', guardId),
      onCellClick,
      onBulkWeek,
    });

  const sectionBulkAction = (scope: 'permanent' | 'standby') => {
    const count = scope === 'standby' ? planner.standbySelectedIds.length : planner.permanentSelectedIds.length;
    return {
      label: `Bulk off-day${count ? ` (${count})` : ''}`,
      onClick: () => onBulkOff(scope),
      disabled: count === 0,
    };
  };

  const permanentRows = sectionRows('permanent');
  const standbyRows = sectionRows('standby');
  const relieverRows = sectionRows('reliever');

  if (planner.loading) {
    return (
      <EmptyState
        title="Loading roster"
        description="Fetching weekly roster data..."
        size="sm"
        contentClassName="py-2"
      />
    );
  }

  if (!planner.data) return null;

  if (!planner.hasRows) {
    return (
      <EmptyState
        title="No roster data"
        description="No guards or relievers matched the current filters."
        size="sm"
        contentClassName="py-4"
      />
    );
  }

  return (
    <div className="space-y-5">
      {permanentRows.length ? (
        <WeeklyRosterSection
          title={WEEKLY_SECTION_COPY.permanent.title}
          description={WEEKLY_SECTION_COPY.permanent.description}
          icon={WEEKLY_SECTION_COPY.permanent.icon}
          rows={permanentRows}
          bulkAction={sectionBulkAction('permanent')}
        />
      ) : null}

      {standbyRows.length ? (
        <WeeklyRosterSection
          title={WEEKLY_SECTION_COPY.standby.title}
          description={WEEKLY_SECTION_COPY.standby.description}
          icon={WEEKLY_SECTION_COPY.standby.icon}
          rows={standbyRows}
          bulkAction={sectionBulkAction('standby')}
        />
      ) : null}

      {relieverRows.length ? (
        <WeeklyRosterSection
          title={WEEKLY_SECTION_COPY.reliever.title}
          description={WEEKLY_SECTION_COPY.reliever.description}
          icon={WEEKLY_SECTION_COPY.reliever.icon}
          rows={relieverRows}
        />
      ) : null}
    </div>
  );
}
