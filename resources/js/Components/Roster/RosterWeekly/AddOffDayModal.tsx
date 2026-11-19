import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS } from '@/Components/Roster/rosterFields';
import type { WeeklyDraftEntry } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Off day dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Marks one day off for one guard, or clears the off day again, by staging the
// change in the planner's draft.
//
// Three things are fixed from the old body: it mounted the legacy
// `@/Components/Modal` shell with its own header and footer markup (design
// contract 8.14), it declared `DraftEntry` again inline - the fifth copy of the
// same six fields, now `WeeklyDraftEntry` - and its two controls wore hand-rolled
// border classes instead of the cluster's field style.
// ===================================================================

export interface AddOffDayModalProps {
  open: boolean;
  onClose: () => void;
  guardId?: number;
  date?: string;
  planLocked: boolean;
  /** Stage the change in the planner's draft. */
  onStage: (entry: WeeklyDraftEntry) => void;
  onSaved: () => void;
}

export default function AddOffDayModal({
  open,
  onClose,
  guardId,
  date,
  planLocked,
  onStage,
  onSaved,
}: AddOffDayModalProps) {
  const { data, setData, reset } = useForm<{
    guard_id: number | '';
    date: string;
    action: 'off' | 'clear';
  }>({
    guard_id: guardId ?? '',
    date: date ?? '',
    action: 'off',
  });

  useEffect(() => {
    if (!open) return;
    setData({
      guard_id: guardId ?? '',
      date: date ?? '',
      action: 'off',
    });
  }, [date, guardId, open, setData]);

  const ready = data.guard_id !== '' && data.date !== '' && !planLocked;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;

    const guardIdValue = Number(data.guard_id);
    onStage(
      data.action === 'clear'
        ? { guard_id: guardIdValue, date: data.date, entry_type: 'off', delete: true }
        : { guard_id: guardIdValue, date: data.date, entry_type: 'off' },
    );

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
          <DialogTitle>Off day</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="grid gap-4">
            <div>
              <Label htmlFor="weekly-off-day-date">Date</Label>
              <Input
                id="weekly-off-day-date"
                type="date"
                value={data.date}
                onChange={(event) => setData('date', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="weekly-off-day-action">Action</Label>
              <select
                id="weekly-off-day-action"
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
