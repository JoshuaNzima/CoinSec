import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { formatBytes } from '@/lib/incidentMedia';
import { INCIDENT_STAGE_LABELS } from '@/lib/incidentBriefFields';
import type { IncidentMedia, IncidentStage } from '@/types/incidents';

interface IncidentMediaGalleryProps {
  mediaByStage: Record<IncidentStage, IncidentMedia[]>;
  stages?: IncidentStage[];
  onDelete?: (media: IncidentMedia) => void;
  deletingId?: number | null;
  emptyDescription?: string;
}

/**
 * Read-only evidence gallery, grouped by the workflow stage each file was
 * captured at, so "what was attached when logging" reads separately from
 * "what was attached when escalating" and "at resolution".
 */
export default function IncidentMediaGallery({
  mediaByStage,
  stages = ['logged', 'escalated', 'resolved'],
  onDelete,
  deletingId = null,
  emptyDescription = 'No files have been attached to this incident yet.',
}: IncidentMediaGalleryProps) {
  const total = stages.reduce((count, stage) => count + (mediaByStage[stage]?.length ?? 0), 0);

  if (total === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
        <IconMapper name="Image" size={24} className="mx-auto text-gray-400 dark:text-gray-500" />
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {stages.map((stage) => {
        const files = mediaByStage[stage] ?? [];

        if (files.length === 0) {
          return null;
        }

        return (
          <div key={stage}>
            <h4 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              {INCIDENT_STAGE_LABELS[stage]}
              <span className="ml-2 text-xs font-normal text-gray-500 dark:text-gray-400">
                {files.length} {files.length === 1 ? 'file' : 'files'}
              </span>
            </h4>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {files.map((media) => (
                <li
                  key={media.id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
                >
                  {media.type === 'video' ? (
                    <video src={media.url} controls className="h-40 w-full bg-black object-contain" />
                  ) : (
                    <a href={media.url} target="_blank" rel="noreferrer" className="block">
                      <img
                        src={media.url}
                        alt={media.caption ?? media.original_name ?? 'Incident evidence'}
                        className="h-40 w-full bg-gray-100 object-cover dark:bg-gray-900"
                      />
                    </a>
                  )}

                  <div className="space-y-1 p-3">
                    <div className="flex items-center gap-2">
                      <IconMapper
                        name={media.type === 'video' ? 'FileVideo' : 'Image'}
                        size={14}
                        className="text-gray-500 dark:text-gray-400"
                      />
                      <span className="truncate text-xs font-medium text-gray-900 dark:text-gray-100">
                        {media.original_name ?? `Attachment ${media.id}`}
                      </span>
                    </div>
                    {media.caption ? <p className="text-xs text-gray-600 dark:text-gray-300">{media.caption}</p> : null}
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatBytes(media.size)}
                      {media.uploader?.name ? ` - ${media.uploader.name}` : ''}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <a
                        href={media.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-coin-700 underline-offset-2 hover:underline dark:text-coin-300"
                      >
                        Open
                      </a>
                      {onDelete ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === media.id}
                          onClick={() => onDelete(media)}
                          className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <IconMapper name="Trash2" size={13} className="mr-1" />
                          {deletingId === media.id ? 'Removing...' : 'Remove'}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
