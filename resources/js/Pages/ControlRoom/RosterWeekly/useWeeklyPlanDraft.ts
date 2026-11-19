import { useCallback, useState } from 'react';
import useToast from '@/Components/ui/use-toast';
import { publishWeeklyPlan, saveWeeklyDraft } from './weeklyPlanApi';
import type { WeeklyDraftEntry, WeeklyShiftType } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// The week's staged changes (master Wave 3.1, Control Room cluster)
// ===================================================================
// What an operator has changed since the last save, and the two writes that
// flush it: Save Draft stores the entries, Publish locks the week.
//
// It is separate from the grid load because the two have different lifetimes:
// the grid is re-read on every filter change, while the draft is user input
// that only these two writes clear. Holding them in one hook meant every
// consumer of either had to carry both.
//
// Both writes refuse early rather than round-trip: no supervisor is a toast (the
// endpoints require one), an empty draft is a toast, and publishing with unsaved
// changes is a toast that names the order to do things in.
// ===================================================================

export interface WeeklyDraftState {
  /** The staged changes, keyed `guardId-date` so a cell has one entry. */
  draftEdits: Record<string, WeeklyDraftEntry>;
  draftCount: number;
  savingDraft: boolean;
  publishing: boolean;
  /** Stage one change for the next save. */
  stageDraftEntry: (entry: WeeklyDraftEntry) => void;
  saveDraft: () => Promise<void>;
  publishPlan: () => Promise<void>;
}

export interface WeeklyDraftOptions {
  supervisorId: number | '';
  weekStartYmd: string;
  shiftType: WeeklyShiftType;
  shiftStartTime: string;
  shiftEndTime: string;
  /** Re-read the week after a write, so the grid reflects what was saved. */
  reload: () => Promise<void>;
}

export function useWeeklyPlanDraft({
  supervisorId,
  weekStartYmd,
  shiftType,
  shiftStartTime,
  shiftEndTime,
  reload,
}: WeeklyDraftOptions): WeeklyDraftState {
  const { toast } = useToast();

  const [draftEdits, setDraftEdits] = useState<Record<string, WeeklyDraftEntry>>({});
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const stageDraftEntry = useCallback((entry: WeeklyDraftEntry) => {
    setDraftEdits((previous) => ({ ...previous, [`${entry.guard_id}-${entry.date}`]: entry }));
  }, []);

  const saveDraft = useCallback(async () => {
    if (!supervisorId) {
      toast({
        title: 'Supervisor required',
        description: 'Select a supervisor to save a weekly plan.',
        variant: 'destructive',
      });
      return;
    }

    const entries = Object.values(draftEdits);
    if (entries.length === 0) {
      toast({ title: 'No changes to save', description: 'Make changes first, then click Save Draft.' });
      return;
    }

    setSavingDraft(true);
    try {
      const result = await saveWeeklyDraft({
        start: weekStartYmd,
        supervisorId: Number(supervisorId),
        shiftType,
        entries,
      });

      if (!result.ok) {
        toast({
          title: 'Failed to save draft',
          description: `Request failed (${result.status})`,
          variant: 'destructive',
        });
        return;
      }

      toast({ title: 'Draft saved', description: `${entries.length} change(s) saved.` });
      setDraftEdits({});
      await reload();
    } finally {
      setSavingDraft(false);
    }
  }, [draftEdits, reload, shiftType, supervisorId, toast, weekStartYmd]);

  const publishPlan = useCallback(async () => {
    if (!supervisorId) {
      toast({
        title: 'Supervisor required',
        description: 'Select a supervisor to publish a weekly plan.',
        variant: 'destructive',
      });
      return;
    }

    if (Object.keys(draftEdits).length > 0) {
      toast({
        title: 'Save draft first',
        description: 'You have unsaved changes. Click Save Draft before publishing.',
        variant: 'destructive',
      });
      return;
    }

    setPublishing(true);
    try {
      const result = await publishWeeklyPlan({
        start: weekStartYmd,
        supervisorId: Number(supervisorId),
        shiftType,
        startTime: shiftStartTime,
        endTime: shiftEndTime,
      });

      if (!result.ok) {
        toast({ title: 'Publish failed', description: `Request failed (${result.status})`, variant: 'destructive' });
        return;
      }

      toast({ title: 'Published', description: 'Weekly plan published.' });
      await reload();
    } finally {
      setPublishing(false);
    }
  }, [draftEdits, reload, shiftEndTime, shiftStartTime, shiftType, supervisorId, toast, weekStartYmd]);

  return {
    draftEdits,
    draftCount: Object.keys(draftEdits).length,
    savingDraft,
    publishing,
    stageDraftEntry,
    saveDraft,
    publishPlan,
  };
}
