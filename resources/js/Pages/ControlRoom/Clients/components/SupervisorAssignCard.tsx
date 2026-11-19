import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { CLIENT_LABEL_CLASS, CLIENT_SELECT_CLASS } from '../clientFormStyles';
import type { ClientSupervisorOption } from '../clientTypes';

// ===================================================================
// Assign the client's supervisor (master Wave 3.1, Control Room cluster)
// ===================================================================
// The supervisor select, the assign button and the current-supervisor banner.
// It was inline in the show page's body.
//
// Removing the supervisor now calls a dedicated `unassignSupervisor` action.
// The old card re-posted `assignSupervisor` with an empty `supervisor_id`,
// which the controller's `required` rule rejects - so a supervisor could be
// set but never cleared.
// ===================================================================

export interface SupervisorAssignCardProps {
  supervisors: ClientSupervisorOption[];
  /** The currently selected value in the select. */
  supervisorId: string;
  /** The assigned supervisor's name, when one is set. */
  assignedName: string | null;
  /** True when the client has a supervisor set. */
  hasSupervisor: boolean;
  processing: boolean;
  /** True while the supervisor is being cleared. */
  clearing: boolean;
  /** The first validation message the server returned, or ''. */
  error: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export default function SupervisorAssignCard({
  supervisors,
  supervisorId,
  assignedName,
  hasSupervisor,
  processing,
  clearing,
  error,
  onChange,
  onSubmit,
  onClear,
}: SupervisorAssignCardProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Assign Supervisor</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">The user account that oversees this client.</p>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <div className="flex-1">
            <label htmlFor="assign-supervisor" className={CLIENT_LABEL_CLASS}>
              Select Supervisor
            </label>
            <select
              id="assign-supervisor"
              className={CLIENT_SELECT_CLASS}
              value={supervisorId}
              onChange={(event) => onChange(event.target.value)}
              required
            >
              <option value="">Choose a supervisor...</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" className="w-full sm:w-auto" disabled={processing}>
            {processing ? 'Assigning...' : 'Assign Supervisor'}
          </Button>
        </form>

        {error ? (
          <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </p>
        ) : null}

        {hasSupervisor ? (
          <div className="mt-4 flex flex-col gap-2 rounded-lg bg-coin-50 p-3 dark:bg-coin-950/20 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-coin-800 dark:text-coin-200">
              Current Supervisor: <span className="font-medium">{assignedName ?? 'Assigned'}</span>
            </div>
            <button
              type="button"
              onClick={onClear}
              disabled={clearing}
              className="shrink-0 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-900/20"
            >
              {clearing ? 'Removing...' : 'Remove'}
            </button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
