import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { formatDateTime } from '@/lib/statusBadges';
import type { IncidentComment } from '@/types/incidents';

interface IncidentTimelineProps {
  comments: IncidentComment[];
  emptyDescription?: string;
}

/**
 * The incident activity timeline (Supervisor Improvement Plan, Phase 5.1).
 *
 * Every supervisor action - log, escalate, resolve - also writes an
 * incident_comment, so this list is the readable history of what happened to
 * the incident and who did it. Comments flagged internal are marked as such so
 * a supervisor knows what the client-facing view will hide.
 */
export default function IncidentTimeline({
  comments,
  emptyDescription = 'Nothing has been recorded against this incident yet.',
}: IncidentTimelineProps) {
  if (comments.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
        <IconMapper name="Clock" size={24} className="mx-auto text-gray-400 dark:text-gray-500" />
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-gray-200 pl-6 dark:border-gray-800">
      {comments.map((comment) => (
        <li key={comment.id} className="relative">
          <span className="absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full bg-coin-100 ring-4 ring-white dark:bg-coin-900/40 dark:ring-gray-950">
            <IconMapper name="MessageSquare" size={11} className="text-coin-700 dark:text-coin-300" />
          </span>

          <div className="rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                {comment.user?.name ?? 'System'}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(comment.created_at)}</span>
              {comment.is_internal ? (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  Internal
                </span>
              ) : null}
            </div>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">{comment.comment}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
