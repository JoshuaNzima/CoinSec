import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import PhotoField from '@/Pages/Guards/components/PhotoField';
import type { GuardRow } from '@/types/guards';

/** What the page needs to build the check-out request body. */
export interface CheckOutSubmission {
  time: string;
  notes: string;
  photo: File | null;
}

interface CheckOutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guard: GuardRow | null;
  submitting: boolean;
  onSubmit: (submission: CheckOutSubmission) => void;
}

function currentTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

/**
 * Single-guard check-out.
 *
 * The dialog restates when and where the guard checked in, so the operator
 * can see what they are closing before they close it.
 */
export default function CheckOutDialog({ open, onOpenChange, guard, submitting, onSubmit }: CheckOutDialogProps) {
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    if (!open) return;

    setTime(currentTime());
    setNotes('');
    setPhoto(null);
  }, [open]);

  const checkedInAt = guard?.attendance?.check_in_time ?? null;
  const checkedInSite = guard?.attendance?.site ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="LogOut" size={20} className="text-coin-500" />
            Check out {guard?.name ?? 'guard'}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded-xl border border-coin-200 bg-coin-50 p-3 dark:border-coin-900/40 dark:bg-coin-900/20">
            <p className="text-sm text-gray-700 dark:text-gray-200">
              <span className="font-medium">Checked in:</span> {checkedInAt ?? 'Not recorded'}
            </p>
            {checkedInSite ? (
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-200">
                <span className="font-medium">Site:</span> {checkedInSite}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="check-out-time">Time *</Label>
            <Input
              id="check-out-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              required
            />
          </div>

          <PhotoField value={photo} onChange={setPhoto} />

          <div className="space-y-1.5">
            <Label htmlFor="check-out-notes">Notes</Label>
            <Textarea
              id="check-out-notes"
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
          <Button type="button" onClick={() => onSubmit({ time, notes, photo })} disabled={submitting}>
            {submitting ? 'Checking out...' : 'Confirm check out'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
