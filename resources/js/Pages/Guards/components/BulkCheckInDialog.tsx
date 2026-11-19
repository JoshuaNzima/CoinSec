import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import BackdateField, { BACKDATE_REASON_MIN_LENGTH } from '@/Pages/Guards/components/BackdateField';
import GuardSiteSelect from '@/Pages/Guards/components/GuardSiteSelect';
import type { ActiveScanLock } from '@/types/supervisor';
import type { GuardSiteOption } from '@/types/guards';

/** What the page needs to build the bulk check-in request body. */
export interface BulkCheckInSubmission {
  siteId: number | null;
  time: string;
  notes: string;
  backdate: boolean;
  backdateReason: string;
}

interface BulkCheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many guards the current selection holds. */
  selectedCount: number;
  sites: GuardSiteOption[];
  activeScan: ActiveScanLock | null;
  submitting: boolean;
  onSubmit: (submission: BulkCheckInSubmission) => void;
}

function currentTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

/** Check in every selected guard at one site and one time. */
export default function BulkCheckInDialog({
  open,
  onOpenChange,
  selectedCount,
  sites,
  activeScan,
  submitting,
  onSubmit,
}: BulkCheckInDialogProps) {
  const [siteId, setSiteId] = useState<number | null>(null);
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [backdate, setBackdate] = useState(false);
  const [backdateReason, setBackdateReason] = useState('');

  useEffect(() => {
    if (!open) return;

    setSiteId(activeScan?.site_id ?? null);
    setTime(currentTime());
    setNotes('');
    setBackdate(false);
    setBackdateReason('');
  }, [open, activeScan?.site_id]);

  const reasonMissing = backdate && backdateReason.length < BACKDATE_REASON_MIN_LENGTH;
  const canSubmit = siteId !== null && !submitting && !reasonMissing;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="LogIn" size={20} className="text-coin-500" />
            Bulk check in ({selectedCount} {selectedCount === 1 ? 'guard' : 'guards'})
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded-xl border border-coin-200 bg-coin-50 p-3 dark:border-coin-900/40 dark:bg-coin-900/20">
            <p className="text-sm text-gray-700 dark:text-gray-200">
              Every selected guard is checked in at the chosen site, with the same time and notes.
            </p>
          </div>

          <GuardSiteSelect sites={sites} value={siteId} onChange={setSiteId} lockedToScan={activeScan !== null} />

          <div className="space-y-1.5">
            <Label htmlFor="bulk-check-in-time">Time *</Label>
            <Input
              id="bulk-check-in-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              required
            />
          </div>

          <BackdateField
            backdate={backdate}
            onBackdateChange={setBackdate}
            reason={backdateReason}
            onReasonChange={setBackdateReason}
          />

          <div className="space-y-1.5">
            <Label htmlFor="bulk-check-in-notes">Notes</Label>
            <Textarea
              id="bulk-check-in-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="Optional notes for all selected guards..."
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => onSubmit({ siteId, time, notes, backdate, backdateReason })}
            disabled={!canSubmit}
          >
            {submitting ? 'Checking in...' : `Check in ${selectedCount} guards`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
