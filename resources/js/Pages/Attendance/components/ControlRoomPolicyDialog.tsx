import React, { useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import type { LastWeekRange } from '../types';

/** The rule as Control Room operators are held to it. */
const OPERATOR_RULES = [
  'Can only edit attendance records on Tuesdays',
  'Can only edit records from the previous week (Monday to Sunday)',
  'Must provide a reason for each edit',
  'The edit window closes at midnight on Tuesday',
];

/** The same rule, for a Super Admin. */
const SUPER_ADMIN_RULES = [
  'Can edit any attendance record at any time',
  'All edits are logged with user ID and timestamp',
  'No restrictions apply',
];

/**
 * The control room's edit-policy reference: the button in the page header and
 * the dialog behind it.
 *
 * The two live together because the dialog has no other entry point - the page
 * opened it from a state flag nothing ever set, so the rule was written down
 * and unreachable.
 */
export default function ControlRoomPolicyDialog({
  isTuesday,
  lastWeekRange,
}: {
  isTuesday: boolean;
  lastWeekRange?: LastWeekRange;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <IconMapper name="Info" size={16} className="mr-2" />
        Edit Policy
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>Attendance Edit Policy</DialogTitle>
          </DialogHeader>

          <DialogBody className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
            <section>
              <h4 className="mb-1 font-medium text-gray-900 dark:text-gray-100">Control Room Operators</h4>
              <ul className="ml-2 list-inside list-disc space-y-1">
                {OPERATOR_RULES.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </section>

            <section>
              <h4 className="mb-1 font-medium text-gray-900 dark:text-gray-100">Super Admins</h4>
              <ul className="ml-2 list-inside list-disc space-y-1">
                {SUPER_ADMIN_RULES.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            </section>

            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 dark:border-yellow-800 dark:bg-yellow-900/20">
              <p className="text-yellow-800 dark:text-yellow-200">
                <strong>Current Period:</strong> {lastWeekRange?.display ?? 'Not set'}
              </p>
              <p className="mt-1 text-yellow-700 dark:text-yellow-300">
                {isTuesday
                  ? 'Today is Tuesday - the edit window is currently OPEN'
                  : 'Today is not Tuesday - the edit window is currently CLOSED'}
              </p>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
