import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import IconMapper from '@/Components/IconMapper';
import { incidentAssignedName, incidentIsClosed } from '../incidentDisplay';
import { incidentRoutes } from '../incidentRoutes';
import type { IncidentAssignableUser, IncidentRow } from '../incidentTypes';

// ===================================================================
// Incident actions card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The state-changing half of the detail view: escalate, resolve, assign, print,
// download and delete. The old detail page put these in a gradient hero banner
// with two raw `router.post` calls and three dead buttons - "Assign to User",
// "Add Comment" and "Create Related Ticket" had no handler at all, so an
// operator could click them and nothing happened.
//
// Assign is a real action now: the controller sends the candidate users the
// assign route validates against, so the control that posts to
// `incidents.assign` cannot offer a value the endpoint would reject.
//
// Escalate and resolve disappear once the incident is resolved or closed, which
// is the one thing the old banner got right. Delete is guarded by a confirm
// panel rather than firing on the first click.
// ===================================================================

export interface IncidentActionsCardProps {
  incident: IncidentRow;
  /** The users the assign route accepts as `assigned_to`. */
  assignableUsers: IncidentAssignableUser[];
}

export default function IncidentActionsCard({ incident, assignableUsers }: IncidentActionsCardProps) {
  const isClosed = incidentIsClosed(incident);
  const [assignedTo, setAssignedTo] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const escalate = () => router.post(incidentRoutes.escalate(incident.id));
  const resolve = () => router.post(incidentRoutes.resolve(incident.id));

  const assign = () => {
    if (!assignedTo) return;
    router.post(incidentRoutes.assign(incident.id), { assigned_to: assignedTo }, { onSuccess: () => setAssignedTo('') });
  };

  const destroy = () => {
    router.delete(incidentRoutes.destroy(incident.id), {
      onSuccess: () => setConfirmingDelete(false),
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Zap" size={20} className="text-coin-500" />
          Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isClosed ? (
          <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
            <IconMapper name="CheckCircle" size={16} className="text-emerald-600 dark:text-emerald-400" />
            This incident is closed out. No further transitions are available.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="incident-assign-to">Assign to</Label>
              <div className="flex gap-2">
                <Select value={assignedTo} onValueChange={setAssignedTo}>
                  <SelectTrigger id="incident-assign-to" className="flex-1">
                    <SelectValue placeholder="Select a user" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableUsers.map((user) => (
                      <SelectItem key={user.id} value={String(user.id)}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" onClick={assign} disabled={!assignedTo} className="gap-1">
                  <IconMapper name="UserPlus" size={16} />
                  Assign
                </Button>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Currently assigned to {incidentAssignedName(incident)}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button type="button" variant="outline" onClick={escalate} className="gap-1">
                <IconMapper name="TrendingUp" size={16} />
                Escalate
              </Button>
              <Button type="button" onClick={resolve} className="gap-1">
                <IconMapper name="CheckCircle" size={16} />
                Resolve
              </Button>
            </div>
          </>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a href={incidentRoutes.print(incident.id)} target="_blank" rel="noopener noreferrer">
            <Button type="button" variant="outline" className="w-full gap-1">
              <IconMapper name="Printer" size={16} />
              Print
            </Button>
          </a>
          <a href={incidentRoutes.pdf(incident.id)} target="_blank" rel="noopener noreferrer">
            <Button type="button" variant="outline" className="w-full gap-1">
              <IconMapper name="Download" size={16} />
              Download PDF
            </Button>
          </a>
        </div>

        <div className="border-t border-gray-200 pt-4 dark:border-gray-800">
          {confirmingDelete ? (
            <div className="space-y-2">
              <p className="text-sm text-gray-700 dark:text-gray-200">
                Delete this incident and its timeline? This cannot be undone.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="button" variant="destructive" onClick={destroy} className="gap-1">
                  <IconMapper name="Trash2" size={16} />
                  Yes, delete
                </Button>
                <Button type="button" variant="outline" onClick={() => setConfirmingDelete(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmingDelete(true)}
              className="w-full gap-1 text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            >
              <IconMapper name="Trash2" size={16} />
              Delete incident
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
