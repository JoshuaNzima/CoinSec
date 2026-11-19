import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import InputError from '@/Components/InputError';
import Select from '@/Components/Select';
import { Button } from '@/Components/ui/button';
import IncidentMediaUploader from '@/Components/Incidents/IncidentMediaUploader';
import { INCIDENT_STAGE_LABELS } from '@/lib/incidentBriefFields';
import type { IncidentUploadItem } from '@/lib/incidentMedia';
import type { IncidentMediaLimits, IncidentStage } from '@/types/incidents';

interface IncidentMediaAttachPanelProps {
  submitUrl: string;
  limits: IncidentMediaLimits;
  stages: IncidentStage[];
  /** Files already attached per stage, so the per-stage ceiling is real. */
  countsByStage: Record<IncidentStage, number>;
  disabled?: boolean;
}

interface AttachForm {
  stage: string;
  media: File[];
  media_captions: string[];
}

/**
 * Attach more evidence to an incident that has already been logged
 * (Supervisor Improvement Plan, Phase 2.1 `supervisor.incidents.media.store`).
 *
 * The stage is chosen explicitly, because evidence added after the fact still
 * has to say which part of the workflow it belongs to.
 */
export default function IncidentMediaAttachPanel({
  submitUrl,
  limits,
  stages,
  countsByStage,
  disabled = false,
}: IncidentMediaAttachPanelProps) {
  const [uploads, setUploads] = useState<IncidentUploadItem[]>([]);

  const { data, setData, post, processing, errors, reset } = useForm<AttachForm>({
    stage: stages[0] ?? 'logged',
    media: [],
    media_captions: [],
  });

  const handleUploadsChange = (next: IncidentUploadItem[]) => {
    setUploads(next);
    setData({
      ...data,
      media: next.map((item) => item.file),
      media_captions: next.map((item) => item.caption),
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    post(submitUrl, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        reset();
        setUploads([]);
      },
    });
  };

  const busy = processing || disabled;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <div className="flex items-center gap-2">
        <IconMapper name="Paperclip" size={17} className="text-gray-500 dark:text-gray-400" />
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Add evidence</h4>
      </div>

      <Select
        label="Stage"
        name="stage"
        value={data.stage}
        onChange={(event) => setData('stage', event.target.value)}
        disabled={busy}
      >
        {stages.map((stage) => (
          <option key={stage} value={stage}>
            {INCIDENT_STAGE_LABELS[stage]}
          </option>
        ))}
      </Select>
      <InputError message={errors.stage} />

      <IncidentMediaUploader
        items={uploads}
        onItemsChange={handleUploadsChange}
        limits={limits}
        existingCount={countsByStage[data.stage as IncidentStage] ?? 0}
        error={errors.media}
        disabled={busy}
        label="Files"
      />

      <div className="flex justify-end">
        <Button type="submit" disabled={busy || uploads.length === 0}>
          <IconMapper name="Upload" size={16} className="mr-2" />
          {processing ? 'Uploading...' : 'Attach files'}
        </Button>
      </div>
    </form>
  );
}
