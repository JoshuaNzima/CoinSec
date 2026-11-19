import React from 'react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { assignmentsForSite } from '../clientDisplay';
import type { ClientAssignmentsBySite, ClientSiteAssignment, ClientSiteRow } from '../clientTypes';

// ===================================================================
// Current site assignments (master Wave 3.1, Control Room cluster)
// ===================================================================
// One block per site listing the guards currently assigned to it, each with a
// Remove action. The lookup comes from `clientDisplay.assignmentsForSite` so
// the panel and the guard count cannot disagree about the same map.
//
// Remove no longer calls the browser's blocking `confirm()`: it asks the page
// to open the shared `ConfirmDialog` (design contract 7.2.4-7.2.5), and the
// request it ends now has a route behind it.
// ===================================================================

export interface SiteAssignmentsCardProps {
  sites: ClientSiteRow[];
  assignmentsBySite: ClientAssignmentsBySite;
  onRequestRemoval: (assignment: ClientSiteAssignment, site: ClientSiteRow) => void;
}

export default function SiteAssignmentsCard({
  sites,
  assignmentsBySite,
  onRequestRemoval,
}: SiteAssignmentsCardProps) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Current Assignments</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Guards assigned to each of this client's sites.</p>
      </CardHeader>
      <CardContent>
        {sites.length === 0 ? (
          <EmptyState
            icon={<IconMapper name="Users" size={36} />}
            title="No sites to staff."
            description="Add a site to this client before assigning guards."
          />
        ) : (
          <div className="space-y-4">
            {sites.map((site) => {
              const assignments = assignmentsForSite(assignmentsBySite, site.id);
              return (
                <div key={site.id} className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <div className="mb-2 font-medium text-gray-900 dark:text-gray-100">{site.name}</div>
                  {assignments.length === 0 ? (
                    <div className="py-2 text-sm text-gray-500 dark:text-gray-400">No guards assigned</div>
                  ) : (
                    <div className="space-y-2">
                      {assignments.map((assignment) => (
                        <div
                          key={assignment.id}
                          className="flex items-center justify-between gap-2 rounded bg-gray-50 p-2 dark:bg-gray-900"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <IconMapper name="User" size={16} className="shrink-0 text-gray-500 dark:text-gray-400" />
                            <span className="truncate text-sm text-gray-900 dark:text-gray-100">
                              {assignment.guard?.name ?? 'Unknown guard'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRequestRemoval(assignment, site)}
                            className="shrink-0 rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
