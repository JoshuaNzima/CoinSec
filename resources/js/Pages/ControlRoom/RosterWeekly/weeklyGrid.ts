import type { WeeklyRosterSectionRow } from '@/Components/Roster/WeeklyRosterSection';
import { weeklyAttendanceBadges, weeklyCellTone, weeklyCellValue, shortDayLabel } from './weeklyDisplay';
import type {
  WeeklyDayKey,
  WeeklyDayMeta,
  WeeklyDraftEntry,
  WeeklyGuardRow,
  WeeklyPlanCell,
  WeeklyRelieverRow,
  WeeklyScope,
  WeeklySite,
} from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Weekly planner grid (master Wave 3.1, Control Room cluster)
// ===================================================================
// What each day cell says, and which day a saved plan, a staged draft and the
// grid payload resolve to. The page derived all of this inside two `useMemo`
// blocks and a `useCallback` that closed over eleven pieces of state, so the
// precedence between a plan entry and a staged edit - the draft wins - was
// readable only by reading the whole component.
//
// It is one function each here: `buildWeeklyPlannedCells` decides what a day
// holds, `buildWeeklyRows` turns that into the rows the section renders.
// ===================================================================

/** What every day of the week resolves to, per guard. */
export interface WeeklyPlannedCells {
  sites: Record<number, Record<WeeklyDayKey, WeeklySite | null>>;
  off: Record<number, Record<WeeklyDayKey, boolean>>;
  hasEntry: Record<number, Record<WeeklyDayKey, boolean>>;
}

/** One day cell, as the row factory hands it to the page's click handler. */
export interface WeeklyCellTarget {
  guardId: number;
  day: WeeklyDayKey;
  /** The site the day resolves to, or null when none does. */
  site: WeeklySite | null;
  /** Whether the day is an off day. */
  off: boolean;
  /** The manual shift behind the day, when there is one. */
  shiftId?: number;
  /** Where the day's assignment came from. */
  source?: WeeklyDayMeta['source'];
  /** Whether the row is a reliever's. */
  isReliever: boolean;
}

export interface BuildWeeklyRowsOptions {
  scope: WeeklyScope;
  guards: WeeklyGuardRow[] | WeeklyRelieverRow[];
  days: WeeklyDayKey[];
  /** Today, as `Y-m-d`, when the payload named it. */
  today?: string;
  planned: WeeklyPlannedCells;
  coveringRelievers?: WeeklyRelieverRow[];
  /** Which rows are ticked, for the bulk off-day action. */
  selectedIds: ReadonlySet<number>;
  onSelectToggle: (guardId: number) => void;
  onCellClick: (target: WeeklyCellTarget) => void;
  /** A reliever row's "Bulk week" action. */
  onBulkWeek: (guardId: number) => void;
}

/** An empty per-day map, one entry per day of the week. */
function emptyDayMap<T>(days: WeeklyDayKey[], value: T): Record<WeeklyDayKey, T> {
  return days.reduce<Record<WeeklyDayKey, T>>((map, day) => {
    map[day] = value;
    return map;
  }, {});
}

/**
 * Every guard's week, with the saved plan and the staged draft folded in.
 *
 * A staged edit is a change the operator has made and not yet saved, so it wins
 * over whatever the plan said for the same guard and day.
 */
export function buildWeeklyPlannedCells(options: {
  guardIds: number[];
  days: WeeklyDayKey[];
  sites: WeeklySite[];
  planEntries: Record<number, Record<WeeklyDayKey, WeeklyPlanCell>> | null;
  draftEdits: Record<string, WeeklyDraftEntry>;
}): WeeklyPlannedCells {
  const { guardIds, days, sites, planEntries, draftEdits } = options;
  const siteById = new Map(sites.map((site) => [site.id, site]));

  const cells: WeeklyPlannedCells = {
    sites: {},
    off: {},
    hasEntry: {},
  };

  guardIds.forEach((guardId) => {
    cells.sites[guardId] = emptyDayMap(days, null);
    cells.off[guardId] = emptyDayMap(days, false);
    cells.hasEntry[guardId] = emptyDayMap(days, false);
  });

  const ensureRow = (guardId: number) => {
    cells.sites[guardId] ??= {};
    cells.off[guardId] ??= {};
    cells.hasEntry[guardId] ??= {};
  };

  // The saved plan, then the staged edits over the top of it.
  Object.entries(planEntries ?? {}).forEach(([guardKey, perDay]) => {
    const guardId = Number(guardKey);
    ensureRow(guardId);

    Object.entries(perDay).forEach(([day, cell]) => {
      cells.hasEntry[guardId][day] = true;
      if (cell.entry_type === 'off') {
        cells.off[guardId][day] = true;
        cells.sites[guardId][day] = null;
        return;
      }

      const siteId = cell.client_site_id ?? null;
      cells.off[guardId][day] = false;
      cells.sites[guardId][day] = siteId ? (siteById.get(Number(siteId)) ?? { id: Number(siteId), name: 'Site' }) : null;
    });
  });

  Object.values(draftEdits).forEach((edit) => {
    if (!edit.guard_id || !edit.date) return;
    ensureRow(edit.guard_id);

    if (edit.delete) {
      cells.sites[edit.guard_id][edit.date] = null;
      cells.off[edit.guard_id][edit.date] = false;
      cells.hasEntry[edit.guard_id][edit.date] = false;
      return;
    }

    cells.hasEntry[edit.guard_id][edit.date] = true;
    if (edit.entry_type === 'off') {
      cells.sites[edit.guard_id][edit.date] = null;
      cells.off[edit.guard_id][edit.date] = true;
      return;
    }

    const siteId = edit.client_site_id;
    cells.sites[edit.guard_id][edit.date] = siteId
      ? (siteById.get(Number(siteId)) ?? { id: Number(siteId), name: 'Site' })
      : null;
    cells.off[edit.guard_id][edit.date] = false;
  });

  return cells;
}

/** The rows one section of the planner renders. */
export function buildWeeklyRows(options: BuildWeeklyRowsOptions): WeeklyRosterSectionRow[] {
  const {
    scope,
    guards,
    days,
    today,
    planned,
    coveringRelievers = [],
    selectedIds,
    onSelectToggle,
    onCellClick,
    onBulkWeek,
  } = options;
  const isReliever = scope === 'reliever';

  return guards
    .filter((guard) => (isReliever ? true : ((guard as WeeklyGuardRow).guard_type || 'permanent') === scope))
    .map<WeeklyRosterSectionRow>((guard) => {
      const guardOff = (guard as WeeklyGuardRow).off ?? {};

      const cells = days.map((day) => {
        const meta = guard.meta?.[day];
        const isManualShift = meta?.source === 'shift';

        // A manual shift on the day is what the row shows for it; otherwise the
        // plan's site and off-day are.
        const hasPlanEntry = !!planned.hasEntry?.[guard.id]?.[day];
        const off = isManualShift
          ? !!guardOff[day]
          : hasPlanEntry
            ? !!planned.off?.[guard.id]?.[day]
            : !!guardOff[day];
        const site = isManualShift
          ? (guard.sites?.[day] ?? null)
          : (planned.sites?.[guard.id]?.[day] ?? guard.sites?.[day] ?? null);
        const assignedRelievers =
          scope === 'permanent' && off && site
            ? coveringRelievers.filter((reliever) => {
                const relieverSite =
                  reliever.meta?.[day]?.source === 'shift'
                    ? reliever.sites?.[day]
                    : (planned.sites?.[reliever.id]?.[day] ?? reliever.sites?.[day]);
                return relieverSite?.id === site.id;
              })
            : [];
        const value =
          scope === 'permanent' && off
            ? assignedRelievers.length
              ? `OFF · ${assignedRelievers.map((reliever) => reliever.name).join(', ')}`
              : 'OFF · RELIEVER NEEDED'
            : weeklyCellValue(scope, off, site);

        const badges = [
          ...(isManualShift ? ['Manual'] : []),
          ...(meta?.source === 'rotation' ? ['Rotation'] : []),
          ...(today && day === today ? weeklyAttendanceBadges(guard.attendance_today) : []),
        ];

        return {
          label: shortDayLabel(day),
          value,
          tone: weeklyCellTone(scope, off, !!site, meta?.source),
          badges,
          onClick: () =>
            onCellClick({
              guardId: guard.id,
              day,
              site,
              off,
              shiftId: meta?.shift_id,
              source: meta?.source,
              isReliever,
            }),
        };
      });

      return {
        id: guard.id,
        name: guard.name,
        employeeId: guard.employee_id,
        typeLabel: isReliever ? 'Reliever' : scope === 'standby' ? 'Standby' : 'Permanent',
        selected: selectedIds.has(guard.id),
        onSelectToggle: isReliever ? undefined : () => onSelectToggle(guard.id),
        actions: isReliever ? [{ label: 'Bulk week', tone: 'secondary', onClick: () => onBulkWeek(guard.id) }] : undefined,
        cells,
      };
    });
}
