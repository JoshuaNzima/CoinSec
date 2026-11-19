import React, { useEffect, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import BackdateField, { BACKDATE_REASON_MIN_LENGTH } from '@/Pages/Guards/components/BackdateField';
import GuardSiteSelect from '@/Pages/Guards/components/GuardSiteSelect';
import PhotoField from '@/Pages/Guards/components/PhotoField';
import type { ActiveScanLock } from '@/types/supervisor';
import type { GuardRow, GuardSiteOption } from '@/types/guards';

/** What the page needs to build the check-in request body. */
export interface CheckInSubmission {
  siteId: number;
  time: string;
  notes: string;
  photo: File | null;
  backdate: boolean;
  backdateReason: string;
}

interface CheckInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  guard: GuardRow | null;
  sites: GuardSiteOption[];
  activeScan: ActiveScanLock | null;
  submitting: boolean;
  onSubmit: (submission: CheckInSubmission) => void;
}

/** The current wall-clock time as `HH:mm`, which is what a `time` input wants. */
function currentTime(): string {
  return new Date().toTimeString().slice(0, 5);
}

/**
 * Single-guard check-in: site, time, optional backdate, optional photo.
 *
 * The site defaults to the active scan lock when one exists, because the
 * platform site-lock rule says a scanned site is the site being checked in
 * at - the operator is not asked again.
 */
export default function CheckInDialog({
  open,
  onOpenChange,
  guard,
  sites,
  activeScan,
  submitting,
  onSubmit,
}: CheckInDialogProps) {
  const [siteId, setSiteId] = useState<number | null>(null);
  const [time, setTime] = useState(currentTime);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [backdate, setBackdate] = useState(false);
  const [backdateReason, setBackdateReason] = useState('');

  // Each time the dialog opens it starts from the scan lock and a fresh time.
  useEffect(() => {
    if (!open) return;

    setSiteId(activeScan?.site_id ?? null);
    setTime(currentTime());
    setNotes('');
    setPhoto(null);
    setBackdate(false);
    setBackdateReason('');
  }, [open, activeScan?.site_id]);

  const reasonMissing = backdate && backdateReason.length < BACKDATE_REASON_MIN_LENGTH;
  const canSubmit = siteId !== null && !submitting && !reasonMissing;

  const submit = () => {
    if (siteId === null) return;

    onSubmit({ siteId, time, notes, photo, backdate, backdateReason });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="LogIn" size={20} className="text-coin-500" />
            Check in {guard?.name ?? 'guard'}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <GuardSiteSelect sites={sites} value={siteId} onChange={setSiteId} lockedToScan={activeScan !== null} />

          <div className="space-y-1.5">
            <Label htmlFor="check-in-time">Time *</Label>
            <Input
              id="check-in-time"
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

          <PhotoField value={photo} onChange={setPhoto} />

          <div className="space-y-1.5">
            <Label htmlFor="check-in-notes">Notes</Label>
            <Textarea
              id="check-in-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              placeholder="Optional notes..."
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={!canSubmit}>
            {submitting ? 'Checking in...' : 'Confirm check in'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
