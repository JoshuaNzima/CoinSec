import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS } from '@/Components/Roster/rosterFields';
import type { WeeklyDayKey, WeeklyDraftEntry } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Bulk off day dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Marks a date range off, or clears it, for every guard ticked in a section of
// the planner. The change is staged in the draft like every other cell edit.
//
// Ported from the legacy `@/Components/Modal` shell (design contract 8.14), and
// the date range compares as `Y-m-d` strings, which sorts chronologically - so
// no `Date` is built and no timezone can shift a boundary.
// ===================================================================

export interface BulkOffModalProps {
  open: boolean;
  onClose: () => void;
  /** The guards the range applies to. */
  guardIds: number[];
  /** The week's days, as `Y-m-d`, which bound the range. */
  days: WeeklyDayKey[];
  planLocked: boolean;
  onStage: (entries: WeeklyDraftEntry[]) => void;
  onSaved: () => void;
}

export default function BulkOffModal({
  open,
  onClose,
  guardIds,
  days,
  planLocked,
  onStage,
  onSaved,
}: BulkOffModalProps) {
  const { data, setData, reset } = useForm<{ start: string; end: string; action: 'off' | 'clear' }>({
    start: days[0] ?? '',
    end: days[days.length - 1] ?? '',
    action: 'off',
  });

  useEffect(() => {
    if (!open) return;
    setData({
      start: days[0] ?? '',
      end: days[days.length - 1] ?? '',
      action: 'off',
    });
  }, [days, open, setData]);

  const ready = guardIds.length > 0 && data.start !== '' && data.end !== '' && !planLocked;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;

    const rangeDays = days.filter((day) => day >= data.start && day <= data.end);
    const entries: WeeklyDraftEntry[] = [];

    guardIds.forEach((guardId) => {
      rangeDays.forEach((day) => {
        entries.push(
          data.action === 'clear'
            ? { guard_id: guardId, date: day, entry_type: 'off', delete: true }
            : { guard_id: guardId, date: day, entry_type: 'off' },
        );
      });
    });

    onStage(entries);
    reset();
    onSaved();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Bulk off day</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="grid gap-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Applies to {guardIds.length} selected guard{guardIds.length === 1 ? '' : 's'}.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="weekly-bulk-off-start">Start</Label>
                <Input
                  id="weekly-bulk-off-start"
                  type="date"
                  value={data.start}
                  onChange={(event) => setData('start', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="weekly-bulk-off-end">End</Label>
                <Input
                  id="weekly-bulk-off-end"
                  type="date"
                  value={data.end}
                  onChange={(event) => setData('end', event.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="weekly-bulk-off-action">Action</Label>
              <select
                id="weekly-bulk-off-action"
                className={ROSTER_FIELD_CLASS}
                value={data.action}
                onChange={(event) => setData('action', event.target.value as 'off' | 'clear')}
              >
                <option value="off">Mark OFF</option>
                <option value="clear">Clear OFF</option>
              </select>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
