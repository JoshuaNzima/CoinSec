import React from 'react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { flagStatusClasses, flagStatusLabel, flagTargetName, flagTypeLabel, formatFlagDate } from '../flagDisplay';
import type { FlagRow } from '../flagTypes';

// ===================================================================
// One flag, as a phone card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The mobile half of the list - the `lg:hidden` block the old page carried
// inline, one card per flag. Lifted out so the list composes a component per
// row shape rather than a nested map inside a map.
// ===================================================================

export interface FlagCardProps {
  flag: FlagRow;
  onView: (flag: FlagRow) => void;
}

export default function FlagCard({ flag, onView }: FlagCardProps) {
  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">#{flag.id}</div>
          <div className="mt-1 break-words text-sm text-gray-700 dark:text-gray-200">{flagTargetName(flag)}</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">{flagTypeLabel(flag.flaggable_type)}</div>
        </div>
        <Badge className={flagStatusClasses(flag.status)}>{flagStatusLabel(flag.status)}</Badge>
      </div>

      <div className="mt-3 text-sm">
        <div className="text-xs text-gray-500 dark:text-gray-400">Reason</div>
        <div className="break-words text-gray-700 dark:text-gray-200">{flag.reason || '—'}</div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-gray-400">Reporter</div>
          <div className="break-words text-gray-700 dark:text-gray-200">{flag.reporter?.name || '—'}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Created</div>
          <div className="text-gray-700 dark:text-gray-200">{formatFlagDate(flag.created_at)}</div>
        </div>
      </div>

      <Button variant="outline" className="mt-4 w-full gap-1" onClick={() => onView(flag)}>
        <IconMapper name="Eye" size={16} />
        View
      </Button>
    </div>
  );
}
