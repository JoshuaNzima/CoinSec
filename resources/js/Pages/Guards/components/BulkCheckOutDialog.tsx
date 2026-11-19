import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';

/** What the page needs to build the bulk check-out request body. */
export interface BulkCheckOutSubmission {
  time: string;
  notes: string;
}

interface BulkCheckOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  submitting: boolean;
  onSubmit: (submission: BulkCheckOutSubmission) => void;
}

function currentTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

/** Check out every selected guard that is currently on duty. */
export default function BulkCheckOutDialog({
  open,
  onOpenChange,
  selectedCount,
  submitting,
  onSubmit,
}: BulkCheckOutDialogProps) {
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;

    setTime(currentTime());
    setNotes('');
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="LogOut" size={20} className="text-coin-500" />
            Bulk check out ({selectedCount} {selectedCount === 1 ? 'guard' : 'guards'})
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Only guards with an open check-in are affected. Guards who are not on duty are skipped.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-check-out-time">Time *</Label>
            <Input
              id="bulk-check-out-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bulk-check-out-notes">Notes</Label>
            <Textarea
              id="bulk-check-out-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="End of shift notes..."
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={() => onSubmit({ time, notes })} disabled={submitting}>
            {submitting ? 'Checking out...' : `Check out ${selectedCount} guards`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
