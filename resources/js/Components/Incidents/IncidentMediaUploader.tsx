import React, { useCallback, useMemo, useRef, useState } from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import {
  acceptAttribute,
  createUploadItem,
  detectMediaType,
  formatBytes,
  mediaLimitsHint,
  mediaTypeLabel,
  releaseUploadItem,
  validateUploadFile,
  type IncidentUploadItem,
} from '@/lib/incidentMedia';
import type { IncidentMediaLimits } from '@/types/incidents';

interface IncidentMediaUploaderProps {
  items: IncidentUploadItem[];
  onItemsChange: (items: IncidentUploadItem[]) => void;
  limits: IncidentMediaLimits;
  /** Files already attached to this stage, so the per-stage ceiling is real. */
  existingCount?: number;
  error?: string;
  disabled?: boolean;
  label?: string;
}

/**
 * Multi-file picker for incident evidence. Images are the default capture and
 * video is accepted at the same stages; every limit comes from
 * config/incidents.php via the `incidentMeta` prop.
 *
 * The component owns nothing: it reports the staged list up on every change,
 * so the parent form decides what to submit.
 */
export default function IncidentMediaUploader({
  items,
  onItemsChange,
  limits,
  existingCount = 0,
  error,
  disabled = false,
  label = 'Evidence',
}: IncidentMediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  const remaining = Math.max(limits.max_per_stage - existingCount - items.length, 0);

  const accepted = useMemo(() => acceptAttribute(limits), [limits]);
  const hint = useMemo(() => mediaLimitsHint(limits), [limits]);

  const addFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) {
        return;
      }

      const problems: string[] = [];
      const additions: IncidentUploadItem[] = [];
      let room = remaining;

      Array.from(fileList).forEach((file) => {
        const problem = validateUploadFile(file, limits);

        if (problem) {
          problems.push(problem);
          return;
        }

        if (room <= 0) {
          problems.push(
            `At most ${limits.max_per_stage} files can be attached to one stage; ${file.name} was not added.`,
          );
          return;
        }

        room -= 1;
        additions.push(createUploadItem(file, limits));
      });

      setRejected(problems);

      if (additions.length > 0) {
        onItemsChange([...items, ...additions]);
      }
    },
    [items, limits, onItemsChange, remaining],
  );

  const removeItem = useCallback(
    (id: string) => {
      const target = items.find((item) => item.id === id);

      if (target) {
        releaseUploadItem(target);
      }

      onItemsChange(items.filter((item) => item.id !== id));
    },
    [items, onItemsChange],
  );

  const setCaption = useCallback(
    (id: string, caption: string) => {
      onItemsChange(items.map((item) => (item.id === id ? { ...item, caption } : item)));
    },
    [items, onItemsChange],
  );

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <Label>{label}</Label>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {items.length + existingCount}/{limits.max_per_stage} attached
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) addFiles(event.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-4 text-center transition ${
          dragging
            ? 'border-coin-500 bg-coin-50 dark:bg-coin-900/20'
            : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40'
        }`}
      >
        <IconMapper name="Upload" size={24} className="mx-auto text-gray-400 dark:text-gray-500" />
        <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
          Drag files here, or{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || remaining <= 0}
            className="font-medium text-coin-700 underline-offset-2 hover:underline disabled:opacity-50 dark:text-coin-300"
          >
            choose files
          </button>
        </p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>
        {remaining <= 0 ? (
          <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">
            This stage is full. Remove a file to add another.
          </p>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={accepted}
          className="hidden"
          disabled={disabled}
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
      </div>

      {rejected.length > 0 ? (
        <ul className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          {rejected.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      ) : null}

      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => {
            const type = detectMediaType(item.file, limits);

            return (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-center dark:border-gray-800 dark:bg-gray-950"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-900">
                  {item.previewUrl ? (
                    <img src={item.previewUrl} alt={item.file.name} className="h-full w-full object-cover" />
                  ) : (
                    <IconMapper name="FileVideo" size={22} className="text-gray-500 dark:text-gray-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{item.file.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {mediaTypeLabel(type)} - {formatBytes(item.file.size)}
                  </p>
                  <Input
                    value={item.caption}
                    onChange={(event) => setCaption(item.id, event.target.value)}
                    placeholder="Add a caption (optional)"
                    disabled={disabled}
                    className="mt-1"
                  />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={() => removeItem(item.id)}
                  className="shrink-0"
                >
                  <IconMapper name="Trash2" size={14} className="mr-1.5" />
                  Remove
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
