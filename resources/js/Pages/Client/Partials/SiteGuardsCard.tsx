import React from 'react';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import GuardListItem from './GuardListItem';
import type { PortalGuardsSite } from '@/types/clientPortalGuards';

interface SiteGuardsCardProps {
  site: PortalGuardsSite;
}

/**
 * Staffing health for a site: assigned guards against the contracted headcount.
 *
 * Deliberately binary — the portal has no notion of a rostered shift, so a site
 * is either fully covered by its assigned guards or it is short.
 */
function staffingState(assigned: number, required: number): { label: string; className: string } {
  if (required > 0 && assigned >= required) {
    return {
      label: 'Fully staffed',
      className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
    };
  }
  if (assigned > 0) {
    return {
      label: 'Partially staffed',
      className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    };
  }
  return {
    label: 'Being covered',
    className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  };
}

/**
 * One protected site: its address, staffing level, the guards assigned to it
 * and the relievers who can cover it.
 */
export default function SiteGuardsCard({ site }: SiteGuardsCardProps) {
  const assignedCount = site.assigned_guards.length;
  const staffing = staffingState(assignedCount, site.required_guards);

  return (
    <Card className="p-4 sm:p-5 dark:bg-gray-800 dark:border-gray-700 flex flex-col">
      {/* Site header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg shrink-0">
            <IconMapper name="Building" size={20} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">{site.name}</h3>
            {site.address && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{site.address}</p>
            )}
          </div>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${staffing.className}`}>
          {staffing.label}
        </span>
      </div>

      {/* Headcount */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Assigned</p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {assignedCount}
            <span className="text-sm font-medium text-gray-400 dark:text-gray-500"> / {site.required_guards}</span>
          </p>
        </div>
        <div className="p-2.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Relievers</p>
          <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{site.relievers.length}</p>
        </div>
      </div>

      {/* Assigned guards */}
      <div className="mt-4 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
          <IconMapper name="UserCheck" size={13} />
          Assigned Guards
        </p>
        {assignedCount > 0 ? (
          <div className="space-y-2">
            {site.assigned_guards.map((guard) => (
              <GuardListItem key={guard.id} guard={guard} role="assigned" />
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-500 dark:text-gray-400 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
            No guards permanently assigned yet.
          </p>
        )}
      </div>

      {/* Relievers covering this site */}
      {site.relievers.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
            <IconMapper name="Users" size={13} />
            Relievers Covering This Site
          </p>
          <div className="space-y-2">
            {site.relievers.map((guard) => (
              <GuardListItem key={guard.id} guard={guard} role="reliever" />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
