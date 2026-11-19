import React, { useEffect, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { GuardRow } from '@/types/guards';

interface StandbyOption {
  id: number;
  name: string;
  employee_id: string;
}

interface MarkAbsentDialogProps {
  open: boolean;
  guard: GuardRow | null;
  standbyGuards: StandbyOption[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (standbyGuardId: number | null) => void;
}

export default function MarkAbsentDialog({
  open,
  guard,
  standbyGuards,
  submitting,
  onClose,
  onSubmit,
}: MarkAbsentDialogProps) {
  const [standbyGuardId, setStandbyGuardId] = useState('');

  useEffect(() => {
    if (open) setStandbyGuardId('');
  }, [open, guard?.id]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Mark guard absent</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit(standbyGuardId === '' ? null : Number(standbyGuardId));
          }}
        >
          <DialogBody className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {guard?.name} will be recorded absent. Select a standby guard to schedule as cover, or leave unassigned
              and follow up later.
            </p>
            <div>
              <label
                htmlFor="absent-standby-guard"
                className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Standby guard
              </label>
              <select
                id="absent-standby-guard"
                value={standbyGuardId}
                onChange={(event) => setStandbyGuardId(event.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              >
                <option value="">No standby assigned</option>
                {standbyGuards.map((standby) => (
                  <option key={standby.id} value={standby.id}>
                    {standby.name} ({standby.employee_id})
                  </option>
                ))}
              </select>
              {standbyGuards.length === 0 ? (
                <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">No active standby guards are available.</p>
              ) : null}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={submitting || !guard}>
              {submitting ? 'Saving...' : 'Confirm absence'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
