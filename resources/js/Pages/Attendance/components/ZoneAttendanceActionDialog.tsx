import React from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import type { AttendanceSiteOption, ZoneAttendanceAction, ZoneGuardRow } from '../types';

const COPY: Record<ZoneAttendanceAction, { title: string; description: string; submit: string; pending: string }> = {
  markpresent: {
    title: 'Mark Present',
    description: 'Confirm the guard is present at the selected site.',
    submit: 'Mark Present',
    pending: 'Marking present',
  },
  markabsent: {
    title: 'Mark Absent',
    description: 'Correct the provisional present record because the guard did not report for duty.',
    submit: 'Mark Absent',
    pending: 'Marking absent',
  },
  checkout: {
    title: 'Check Out',
    description: 'Record the check-out time and an optional note.',
    submit: 'Check Out',
    pending: 'Checking out',
  },
};

/** A site option's label: the flattened name where the controller sends one. */
function siteLabel(site: AttendanceSiteOption): string {
  return site.full_name ?? site.name;
}

/**
 * The zone commander's mark-present / mark-absent / check-out dialog.
 *
 * One dialog serves both actions: the fields are identical, only the copy and
 * the meaning of the submit differ, and two dialogs would be two places to fix
 * the same site-lock rule. The site is locked while checking out, because the
 * check-out has to land on the site the guard checked in at.
 */
export default function ZoneAttendanceActionDialog({
  open,
  action,
  guard,
  sites,
  siteId,
  notes,
  submitting,
  onSiteIdChange,
  onNotesChange,
  onClose,
  onSubmit,
}: {
  open: boolean;
  action: ZoneAttendanceAction;
  guard: ZoneGuardRow | null;
  sites: AttendanceSiteOption[];
  siteId: number | '';
  notes: string;
  submitting: boolean;
  onSiteIdChange: (value: number | '') => void;
  onNotesChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  const copy = COPY[action];
  const isCheckout = action === 'checkout';
  const isMarkAbsent = action === 'markabsent';

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{guard ? `${copy.title}: ${guard.name}` : copy.title}</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">{copy.description}</p>

          {!isMarkAbsent && (
            <div className="space-y-1.5">
              <Label htmlFor="zone-attendance-site">Site</Label>
              <select
                id="zone-attendance-site"
                value={siteId}
                disabled={isCheckout}
                onChange={(event) => onSiteIdChange(event.target.value ? Number(event.target.value) : '')}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-coin-500 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              >
                <option value="">Select site</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {siteLabel(site)}
                  </option>
                ))}
              </select>
              {isCheckout && (
                <p className="text-xs text-gray-500 dark:text-gray-400">Site is locked to the check-in record.</p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="zone-attendance-notes">Notes (optional)</Label>
            <Input
              id="zone-attendance-notes"
              value={notes}
              placeholder="Context for this record"
              onChange={(event) => onNotesChange(event.target.value)}
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant={isCheckout || isMarkAbsent ? 'destructive' : 'default'}
            onClick={onSubmit}
            disabled={submitting || !guard || (!isMarkAbsent && !siteId)}
          >
            {submitting ? `${copy.pending}...` : copy.submit}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
