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
    <Card className="flex flex-col rounded-2xl border-gray-200/80 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
      {/* Site header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="shrink-0 rounded-xl bg-blue-50 p-2 text-blue-700 ring-1 ring-inset ring-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:ring-blue-900/50">
            <IconMapper name="Building" size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="break-words font-semibold text-gray-950 dark:text-white">{site.name}</h3>
            {site.address && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                {site.address}
              </p>
            )}
          </div>
        </div>
        <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${staffing.className}`}>
          {staffing.label}
        </span>
      </div>

      {/* Headcount */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="rounded-xl border border-gray-200/70 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Assigned
          </p>
          <p className="mt-1 text-lg font-bold leading-none text-gray-950 dark:text-white">
            {assignedCount}
            <span className="text-sm font-medium text-gray-400 dark:text-gray-500"> / {site.required_guards}</span>
          </p>
        </div>
        <div className="rounded-xl border border-gray-200/70 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Relievers
          </p>
          <p className="mt-1 text-lg font-bold leading-none text-gray-950 dark:text-white">{site.relievers.length}</p>
        </div>
      </div>

      {/* Assigned guards */}
      <div className="mt-4 flex-1">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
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
          <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3 text-xs leading-relaxed text-gray-600 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-400">
            No guards permanently assigned yet.
          </p>
        )}
      </div>

      {/* Relievers covering this site */}
      {site.relievers.length > 0 && (
        <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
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
