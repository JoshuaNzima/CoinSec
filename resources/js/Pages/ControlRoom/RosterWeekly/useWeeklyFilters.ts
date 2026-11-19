import { useCallback, useMemo, useState } from 'react';
import { weeklyShiftTimeDefaults, startOfWeekMonday, formatYmd } from './weeklyDisplay';
import type { WeeklyShiftType, WeeklySupervisorOption } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Weekly planner filters (master Wave 3.1, Control Room cluster)
// ===================================================================
// The week, the zone, the supervisor, the shift type and its two times, plus
// whether the filter panel is open. The old page held all of it as seven
// `useState` calls in among the grid's state, so the effect that re-derived the
// shift times when the type changed sat four hundred lines from the inputs that
// set it.
// ===================================================================

export interface WeeklyFilters {
  /** The Monday the planner is showing. */
  weekStart: Date;
  zoneId: number | '';
  supervisorId: number | '';
  shiftType: WeeklyShiftType;
  shiftStartTime: string;
  shiftEndTime: string;
}

export interface WeeklyFiltersState extends WeeklyFilters {
  /** The week as `Y-m-d`, for the endpoints and the header. */
  weekStartYmd: string;
  filtersOpen: boolean;
  /** How many filters differ from their opening value, for the panel's badge. */
  activeFilterCount: number;
  /** The supervisor's name, when one is chosen. */
  selectedSupervisorLabel: string;
  setWeekStart: (date: Date) => void;
  setZoneId: (zoneId: number | '') => void;
  setSupervisorId: (id: number | '') => void;
  setShiftType: (shiftType: WeeklyShiftType) => void;
  setShiftStartTime: (time: string) => void;
  setShiftEndTime: (time: string) => void;
  toggleFilters: () => void;
  /** Put every filter back to its opening value. */
  resetFilters: () => void;
}

/** Today's week, or the one the controller rendered the page with. */
function openingWeek(initialWeekStart?: string): Date {
  return initialWeekStart ? startOfWeekMonday(new Date(initialWeekStart)) : startOfWeekMonday(new Date());
}

export function useWeeklyFilters(options: {
  initialWeekStart?: string;
  supervisors: WeeklySupervisorOption[];
}): WeeklyFiltersState {
  const { initialWeekStart, supervisors } = options;

  const [weekStart, setWeekStartState] = useState<Date>(() => openingWeek(initialWeekStart));
  const [zoneId, setZoneId] = useState<number | ''>('');
  const [supervisorId, setSupervisorId] = useState<number | ''>('');
  const [shiftType, setShiftTypeState] = useState<WeeklyShiftType>('day');
  const [shiftStartTime, setShiftStartTime] = useState<string>(() => weeklyShiftTimeDefaults('day').start_time);
  const [shiftEndTime, setShiftEndTime] = useState<string>(() => weeklyShiftTimeDefaults('day').end_time);
  const [filtersOpen, setFiltersOpen] = useState(false);

  /**
   * Change the shift type and the two times with it.
   *
   * The old pair of states was re-synced by an effect keyed on the type, so the
   * times lagged the type by a render and a publish could read either. Setting
   * all three together leaves nothing to sync.
   */
  const setShiftType = useCallback((next: WeeklyShiftType) => {
    const defaults = weeklyShiftTimeDefaults(next);
    setShiftTypeState(next);
    setShiftStartTime(defaults.start_time);
    setShiftEndTime(defaults.end_time);
  }, []);

  const setWeekStart = useCallback((date: Date) => setWeekStartState(startOfWeekMonday(date)), []);

  const resetFilters = useCallback(() => {
    setZoneId('');
    setSupervisorId('');
    setShiftType('day');
  }, [setShiftType]);

  const activeFilterCount = useMemo(
    () => [zoneId, supervisorId, shiftType !== 'day' ? shiftType : null].filter(Boolean).length,
    [shiftType, supervisorId, zoneId],
  );

  const selectedSupervisorLabel = useMemo(() => {
    if (!supervisorId) return '';
    return supervisors.find((supervisor) => supervisor.id === supervisorId)?.name ?? '';
  }, [supervisors, supervisorId]);

  return {
    weekStart,
    weekStartYmd: formatYmd(weekStart),
    zoneId,
    supervisorId,
    shiftType,
    shiftStartTime,
    shiftEndTime,
    filtersOpen,
    activeFilterCount,
    selectedSupervisorLabel,
    setWeekStart,
    setZoneId,
    setSupervisorId,
    setShiftType,
    setShiftStartTime,
    setShiftEndTime,
    toggleFilters: () => setFiltersOpen((open) => !open),
    resetFilters,
  };
}
