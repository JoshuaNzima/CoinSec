import { useCallback, useEffect, useMemo, useState } from 'react';
import useToast from '@/Components/ui/use-toast';
import { buildWeeklyPlannedCells, type WeeklyPlannedCells } from './weeklyGrid';
import { formatYmd } from './weeklyDisplay';
import { fetchWeeklyGrid, fetchWeeklyPlan } from './weeklyPlanApi';
import { useWeeklyPlanDraft } from './useWeeklyPlanDraft';
import type {
  WeeklyDraftEntry,
  WeeklyGridData,
  WeeklyPlanCell,
  WeeklyPlanStatus,
  WeeklyRelieverRow,
  WeeklySite,
  WeeklyGuardRow,
} from '@/Components/Roster/weeklyTypes';
import type { WeeklyFiltersState } from './useWeeklyFilters';

// ===================================================================
// Weekly planner state (master Wave 3.1, Control Room cluster)
// ===================================================================
// The week's grid, the supervisor's saved plan, what every guard's week
// resolves to, and which guards are ticked. The page kept all of it in one
// 800-line component together with the filter state and six modal states, which
// is what made a cell click on the fifth guard of the standby list a hundred
// lines of closure.
//
// Two things stay deliberately outside this hook: the filters, which are handed
// in so a reload always reads the filters the operator can see, and the staged
// changes, which are `useWeeklyPlanDraft` - a draft has a different lifetime
// from a grid that is re-read on every filter change.
//
// The load is one callback with optional overrides, so "reload as things stand"
// and "reload against the values Reset just cleared" are the same code path.
// ===================================================================

export interface WeeklyPlannerState {
  data: WeeklyGridData | null;
  loading: boolean;
  plan: WeeklyPlanStatus | null;
  draftCount: number;
  savingDraft: boolean;
  publishing: boolean;
  /** A published plan is locked: its cells stage nothing. */
  planLocked: boolean;
  days: string[];
  sites: WeeklySite[];
  guards: WeeklyGuardRow[];
  relievers: WeeklyRelieverRow[];
  /** What every guard's week resolves to, plan and draft folded together. */
  planned: WeeklyPlannedCells;
  hasRows: boolean;
  permanentSelectedIds: number[];
  standbySelectedIds: number[];
  toggleGuardSelection: (scope: 'permanent' | 'standby', guardId: number) => void;
  clearSelection: (scope: 'permanent' | 'standby') => void;
  /** Fetch the week again, optionally against different filters. */
  load: (overrides?: { weekStart?: Date; zoneId?: number | ''; supervisorId?: number | '' }) => Promise<void>;
  /** Fetch the week again against the filters as they stand. */
  reload: () => Promise<void>;
  /** Stage one change for the next draft save. */
  stageDraftEntry: (entry: WeeklyDraftEntry) => void;
  saveDraft: () => Promise<void>;
  publishPlan: () => Promise<void>;
}

export function useWeeklyPlanner(filters: WeeklyFiltersState): WeeklyPlannerState {
  const { toast } = useToast();
  const { weekStart, weekStartYmd, zoneId, supervisorId, shiftType, shiftStartTime, shiftEndTime } = filters;

  const [data, setData] = useState<WeeklyGridData | null>(null);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<WeeklyPlanStatus | null>(null);
  const [planEntries, setPlanEntries] = useState<Record<number, Record<string, WeeklyPlanCell>> | null>(null);
  const [selectedPermanent, setSelectedPermanent] = useState<number[]>([]);
  const [selectedStandby, setSelectedStandby] = useState<number[]>([]);

  const load = useCallback(
    async (overrides?: { weekStart?: Date; zoneId?: number | ''; supervisorId?: number | '' }) => {
      const targetWeek = overrides?.weekStart ?? weekStart;
      const targetZone = overrides?.zoneId ?? zoneId;
      const targetSupervisor = overrides?.supervisorId ?? supervisorId;
      const start = formatYmd(targetWeek);

      setLoading(true);
      try {
        if (targetSupervisor) {
          const saved = await fetchWeeklyPlan({
            start,
            shiftType,
            supervisorId: Number(targetSupervisor),
          });
          setPlan(saved.data?.plan ?? null);
          setPlanEntries(saved.data?.entries ?? null);
        } else {
          setPlan(null);
          setPlanEntries(null);
        }

        const grid = await fetchWeeklyGrid({
          start,
          shiftType,
          zoneId: targetZone,
          supervisorId: targetSupervisor,
        });

        if (!grid.ok) {
          toast({
            title: 'Failed to load roster',
            description: `Request failed (${grid.status})`,
            variant: 'destructive',
          });
          setData(null);
          return;
        }

        setData(grid.data);
      } finally {
        setLoading(false);
      }
    },
    // The week is read through `formatYmd(targetWeek)`, so the callback depends
    // on the `Date` it falls back to - not on the `Y-m-d` string the header and
    // the writes format.
    [shiftType, supervisorId, toast, weekStart, zoneId],
  );

  const reload = useCallback(() => load(), [load]);

  useEffect(() => {
    void load();
  }, [load]);

  const draft = useWeeklyPlanDraft({
    supervisorId,
    weekStartYmd,
    shiftType,
    shiftStartTime,
    shiftEndTime,
    reload,
  });

  const days = useMemo(() => (Array.isArray(data?.days) ? data.days : []), [data?.days]);
  const sites = useMemo(() => (Array.isArray(data?.sites) ? data.sites : []), [data?.sites]);
  const guards = useMemo(() => (Array.isArray(data?.guards) ? data.guards : []), [data?.guards]);
  const relievers = useMemo(() => (Array.isArray(data?.relievers) ? data.relievers : []), [data?.relievers]);

  const planned = useMemo(
    () =>
      buildWeeklyPlannedCells({
        guardIds: [...guards, ...relievers].map((guard) => guard.id),
        days,
        sites,
        planEntries,
        draftEdits: draft.draftEdits,
      }),
    [days, draft.draftEdits, guards, planEntries, relievers, sites],
  );

  const toggleGuardSelection = useCallback((scope: 'permanent' | 'standby', guardId: number) => {
    const setter = scope === 'permanent' ? setSelectedPermanent : setSelectedStandby;
    setter((previous) =>
      previous.includes(guardId) ? previous.filter((id) => id !== guardId) : [...previous, guardId],
    );
  }, []);

  const clearSelection = useCallback((scope: 'permanent' | 'standby') => {
    (scope === 'permanent' ? setSelectedPermanent : setSelectedStandby)([]);
  }, []);

  return {
    data,
    loading,
    plan,
    draftCount: draft.draftCount,
    savingDraft: draft.savingDraft,
    publishing: draft.publishing,
    planLocked: plan?.status === 'published',
    days,
    sites,
    guards,
    relievers,
    planned,
    hasRows: guards.length > 0 || relievers.length > 0,
    permanentSelectedIds: selectedPermanent,
    standbySelectedIds: selectedStandby,
    toggleGuardSelection,
    clearSelection,
    load,
    reload,
    stageDraftEntry: draft.stageDraftEntry,
    saveDraft: draft.saveDraft,
    publishPlan: draft.publishPlan,
  };
}
