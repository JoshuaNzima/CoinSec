import React from 'react';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import { Button } from '@/Components/ui/button';
import type { GuardRow } from '@/types/guards';

/**
 * The assign-leader dialog.
 *
 * The two surfaces assign different things: Control Room hands guards to a
 * guard with the supervisor or sergeant position (the `leader_id` the endpoint
 * validates against the guards table), Admin hands them to a user account (the
 * `supervisor_id` it validates against users). Which list is offered is the
 * caller's decision - it passes `candidates` and a `label` - so the dialog
 * itself stays a picker.
 */
export default function AssignSupervisorDialog({
  open,
  guards,
  candidates,
  label,
  busy,
  onSubmit,
  onUnassign,
  onCancel,
}: {
  open: boolean;
  guards: GuardRow[];
  candidates: { id: number; name: string }[];
  label: string;
  busy: boolean;
  onSubmit: (assigneeId: number) => void;
  onUnassign?: () => void;
  onCancel: () => void;
}) {
  const [assigneeId, setAssigneeId] = React.useState('');

  // A fresh open must not carry the previous choice.
  React.useEffect(() => {
    if (open) setAssigneeId('');
  }, [open]);

  const count = guards.length;

  return (
    <Modal show={open} onClose={onCancel} maxWidth="md">
      <form
        className="space-y-4 bg-white p-4 dark:bg-gray-900 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!assigneeId) return;
          onSubmit(Number(assigneeId));
        }}
      >
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-900/30">
            <IconMapper name="UserPlus" size={20} className="text-purple-600 dark:text-purple-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Assign {label}</h3>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300">
          {count === 1 ? (
            <>
              Hand <span className="font-medium">{guards[0].name}</span> to a {label.toLowerCase()}.
            </>
          ) : (
            <>
              Hand <span className="font-medium">{count} guards</span> to a {label.toLowerCase()}.
            </>
          )}
        </p>

        <div>
          <label htmlFor="assign-supervisor" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            {label}
          </label>
          <select
            id="assign-supervisor"
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-purple-500 focus:ring-2 focus:ring-purple-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            <option value="">Select {label.toLowerCase()}...</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          {onUnassign ? (
            <Button type="button" variant="outline" disabled={busy} onClick={onUnassign}>
              Unassign
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={!assigneeId || busy} className="bg-purple-600 hover:bg-purple-700">
            {busy ? (
              <>
                <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                Assigning...
              </>
            ) : (
              'Assign'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
