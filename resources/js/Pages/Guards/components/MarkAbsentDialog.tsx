import React, { useEffect, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { GuardRow } from '@/types/guards';
import { PATTERN_WEEKDAYS } from '@/Pages/ControlRoom/Shifts/patternDisplay';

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
  onSubmit: (submission: {
    standbyGuardId: number | null;
    makePermanent: boolean;
    defaultOffDay: number | null;
  }) => void;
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
  const [makePermanent, setMakePermanent] = useState(false);
  const [defaultOffDay, setDefaultOffDay] = useState<number | ''>('');

  useEffect(() => {
    if (open) {
      setStandbyGuardId('');
      setMakePermanent(false);
      setDefaultOffDay(guard?.default_off_day ?? '');
    }
  }, [open, guard?.id, guard?.default_off_day]);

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
            onSubmit({
              standbyGuardId: standbyGuardId === '' ? null : Number(standbyGuardId),
              makePermanent,
              defaultOffDay: makePermanent && defaultOffDay !== '' ? defaultOffDay : null,
            });
          }}
        >
          <DialogBody className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {guard?.name} will be recorded absent. Select a standby guard to cover the same site and shift time, or
              leave unassigned and follow up later.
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
            {standbyGuardId !== '' && (
              <div className="space-y-3 rounded-md border border-gray-200 p-3 dark:border-gray-700">
                <label className="flex items-start gap-2 text-sm text-gray-800 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={makePermanent}
                    onChange={(event) => setMakePermanent(event.target.checked)}
                    className="mt-0.5 rounded border-gray-300 dark:border-gray-600"
                  />
                  <span>Promote standby to permanently replace this guard at the posting.</span>
                </label>
                {makePermanent && (
                  <div>
                    <label htmlFor="replacement-off-day" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Weekly day off
                    </label>
                    <select
                      id="replacement-off-day"
                      required
                      value={defaultOffDay}
                      onChange={(event) => setDefaultOffDay(event.target.value === '' ? '' : Number(event.target.value))}
                      className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    >
                      <option value="">Choose a weekly day off</option>
                      {PATTERN_WEEKDAYS.map((day, index) => (
                        <option key={day} value={index}>{day}</option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      The standby guard will take over the posting and recurring shift. Existing attendance and completed shifts remain unchanged.
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={submitting || !guard || (makePermanent && defaultOffDay === '')}
            >
              {submitting ? 'Saving...' : 'Confirm absence'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
