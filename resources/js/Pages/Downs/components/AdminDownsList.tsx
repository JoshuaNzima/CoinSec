import React from 'react';
import { Button } from '@/Components/ui/button';
import EmptyState from '@/Components/ui/empty-state';
import { downTypeTone } from './downStatusTone';
import type { Down } from '../types';

/**
 * Compact lifecycle list shared by the Admin and HR surfaces.
 *
 * Abscond is offered on every unresolved row except one already absconding -
 * the original page guarded the same way, and a second abscond on the same
 * down is a no-op the server would reject anyway.
 */
export default function AdminDownsList({
  downs,
  onEscalate,
  onResolve,
  onAbscond,
  onViewGuard,
}: {
  downs: Down[];
  onEscalate: (id: number) => void;
  onResolve: (id: number) => void;
  onAbscond: (id: number) => void;
  onViewGuard?: (id: number) => void;
}) {
  if (downs.length === 0) {
    return (
      <EmptyState title="No open downs" description="You're clear right now. New downs will appear here." size="sm" />
    );
  }

  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      {downs.map((down) => {
        const type = downTypeTone(down.type);
        const guardId = down.guard_relation?.id ?? down.guard?.id ?? null;
        const guardEmployeeId = down.guard_relation?.employee_id ?? down.guard?.employee_id ?? null;
        const isResolved = down.status === 'resolved';

        return (
          <div key={down.id} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <div className="font-medium text-gray-900 dark:text-gray-100">
                {down.title} <span className={`ml-2 text-xs font-medium ${type.colour}`}>{type.label}</span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <span>Status: {down.status}</span>
                {down.escalation_level > 0 && <span>- Escalation {down.escalation_level}</span>}
                {guardId && onViewGuard && (
                  <>
                    <span aria-hidden="true">-</span>
                    <button
                      type="button"
                      onClick={() => onViewGuard(guardId)}
                      className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
                    >
                      View Guard{guardEmployeeId ? ` (${guardEmployeeId})` : ''}
                    </button>
                  </>
                )}
              </div>

              {down.description && (
                <div className="mt-1 line-clamp-2 text-sm text-gray-600 dark:text-gray-300">{down.description}</div>
              )}
            </div>

            {!isResolved && (
              <div className="flex flex-shrink-0 flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => onEscalate(down.id)}>
                  Escalate
                </Button>
                <Button variant="outline" size="sm" onClick={() => onResolve(down.id)}>
                  Resolve
                </Button>
                {down.status !== 'absconding' && (
                  <Button variant="outline" size="sm" onClick={() => onAbscond(down.id)}>
                    Abscond
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
