import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { getInitials } from '@/utils/initials';
import type { PortalGuard } from '@/types/clientPortalGuards';

/** How the guard is being presented in this particular list. */
export type GuardListItemRole = 'assigned' | 'reliever' | 'standby';

interface GuardListItemProps {
  guard: PortalGuard;
  role: GuardListItemRole;
}

interface RoleStyle {
  /** Avatar circle + icon tint. */
  avatar: string;
  /** Small pill describing the role. */
  pill: string;
  label: string;
}

const ROLE_STYLES: Record<GuardListItemRole, RoleStyle> = {
  assigned: {
    avatar: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
    label: 'Assigned',
  },
  reliever: {
    avatar: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    pill: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    label: 'Reliever',
  },
  standby: {
    avatar: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    label: 'Standby',
  },
};

/** Turn a raw `position` value (`guard`, `sergeant`…) into a display label. */
function formatPosition(position: string | null): string {
  if (!position) return 'Security Guard';
  const spaced = position.replace(/[_-]+/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * One guard row for the Client Portal "My Guards" page.
 *
 * Shows who the guard is and how to reach them — never when they work.
 */
export default function GuardListItem({ guard, role }: GuardListItemProps) {
  const style = ROLE_STYLES[role];

  return (
    <div className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${style.avatar}`}
        aria-hidden="true"
      >
        {getInitials(guard.name)}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{guard.name}</p>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide ${style.pill}`}>
            {style.label}
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span className="inline-flex items-center gap-1">
            <IconMapper name="Shield" size={12} />
            {formatPosition(guard.position)}
          </span>
          {guard.employee_id && (
            <span className="inline-flex items-center gap-1">
              <IconMapper name="BadgeCheck" size={12} />
              <span className="font-mono">{guard.employee_id}</span>
            </span>
          )}
        </div>

        {guard.phone && (
          <a
            href={`tel:${guard.phone}`}
            className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
          >
            <IconMapper name="Phone" size={12} />
            {guard.phone}
          </a>
        )}
      </div>
    </div>
  );
}
