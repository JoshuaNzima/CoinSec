import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { formatIncidentDateTime } from '../incidentDisplay';
import type { IncidentCommentRow } from '../incidentTypes';

// ===================================================================
// Incident timeline card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The comments and state-transition history. The old detail page rendered
// "No comments yet. Be the first to add a comment." as a fixed string while the
// controller loaded `comments.user` on every request - so the timeline the
// supervisor workflow writes (every escalate and resolve appends an entry) was
// fetched, sent, and then thrown away. It renders now.
// ===================================================================

export interface IncidentCommentsCardProps {
  comments: IncidentCommentRow[] | undefined;
}

export default function IncidentCommentsCard({ comments }: IncidentCommentsCardProps) {
  const rows = Array.isArray(comments) ? comments : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="MessageSquare" size={20} className="text-coin-500" />
          Timeline
          {rows.length > 0 ? (
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({rows.length})</span>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState
            title="No timeline entries yet"
            description="Escalations and resolutions are recorded here as they happen."
            icon={<IconMapper name="MessageSquare" size={28} />}
          />
        ) : (
          <ul className="divide-y divide-gray-200 dark:divide-gray-800">
            {rows.map((comment) => (
              <li key={comment.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {comment.user?.name || 'Unknown'}
                    </span>
                    {comment.is_internal ? (
                      <Badge variant="warning" className="gap-1">
                        <IconMapper name="Lock" size={12} />
                        Internal
                      </Badge>
                    ) : null}
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatIncidentDateTime(comment.created_at)}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">
                  {comment.comment}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
