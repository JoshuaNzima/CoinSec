import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import type { ShiftTemplateRow } from '../../types';
import { formatShiftClock } from '../shiftDisplay';

/**
 * One shift template.
 *
 * A template is the reusable definition of a shift - its name, its hours and
 * how many guards it needs. It carries no dates: the days a guard actually
 * works come from their standing pattern (`GuardShiftPattern`) and are written
 * onto the roster by `GuardShiftScheduler`. The card therefore shows only what
 * the template itself owns, and reports which template a View or Edit click was
 * for so the page keeps the one "which template is open" state.
 *
 * The hours go through `formatShiftClock` because `Shift` casts `start_time`
 * and `end_time` to `datetime`: the wire value is an ISO instant and printing
 * it raw put the whole timestamp on the card.
 */
export default function ShiftTemplateCard({
  template,
  isLoading,
  onView,
  onEdit,
}: {
  template: ShiftTemplateRow;
  isLoading: boolean;
  onView: (templateId: number) => void;
  onEdit: (template: ShiftTemplateRow) => void;
}) {
  const hours = `${formatShiftClock(template.start_time)} - ${formatShiftClock(template.end_time)}`;
  const requiredGuards = template.required_guards ?? 0;

  return (
    <div className="group rounded-xl border border-gray-200 bg-white transition-all duration-200 hover:border-coin-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-coin-700">
      <div className="p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h4 className="truncate font-semibold text-gray-900 dark:text-gray-100" title={template.name}>
              {template.name}
            </h4>
            <div className="mt-1 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <IconMapper name="Clock" size={14} />
              <span>{hours}</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {template.is_global && <Badge variant="secondary">General</Badge>}
            {template.status && template.status !== 'active' && (
              <Badge variant="outline" className="capitalize">
                {template.status}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <IconMapper name="Users" size={14} />
            {requiredGuards} guard{requiredGuards === 1 ? '' : 's'} required
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onView(template.id)}
              className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
              disabled={isLoading}
              title="View this template"
              aria-label={`View ${template.name}`}
            >
              <IconMapper name="Eye" size={16} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(template)}
              className="rounded-md p-1.5 text-coin-600 transition-colors hover:bg-coin-50 hover:text-coin-700 dark:text-coin-400 dark:hover:bg-coin-950/30 dark:hover:text-coin-300"
              title="Edit this template"
              aria-label={`Edit ${template.name}`}
            >
              <IconMapper name="Pencil" size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
