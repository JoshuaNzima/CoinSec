import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import InputError from '@/Components/InputError';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IncidentBriefFields from '@/Components/Incidents/IncidentBriefFields';
import IncidentMediaUploader from '@/Components/Incidents/IncidentMediaUploader';
import { INCIDENT_BRIEF_FIELDS_BY_ACTION } from '@/lib/incidentBriefFields';
import type { IncidentBriefFieldKey } from '@/lib/incidentBriefFields';
import type { IncidentUploadItem } from '@/lib/incidentMedia';
import type { IncidentMediaLimits } from '@/types/incidents';

type IncidentAction = 'escalate' | 'resolve';

interface IncidentActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: IncidentAction;
  submitUrl: string;
  limits: IncidentMediaLimits;
  /** Files already attached to this stage, so the per-stage ceiling is real. */
  existingCount?: number;
  /** What the user is being asked to narrate, shown under the title. */
  note?: string;
}

interface IncidentActionForm {
  cause: string;
  action_plan: string;
  escalation_brief: string;
  resolution_summary: string;
  media: File[];
  media_captions: string[];
  [key: string]: string | File[] | string[];
}

const COPY: Record<IncidentAction, { title: string; note: string; submit: string; icon: string }> = {
  escalate: {
    title: 'Escalate this incident',
    note: 'The Control Room is told immediately. What you write here is what they act on.',
    submit: 'Escalate',
    icon: 'ArrowRight',
  },
  resolve: {
    title: 'Resolve this incident',
    note: 'Resolution closes the incident and stamps who closed it and when.',
    submit: 'Resolve',
    icon: 'CheckCircle2',
  },
};

/**
 * The escalate / resolve dialog (Supervisor Improvement Plan, Phase 5.1).
 *
 * Both actions capture a required narrative brief and optional evidence, so
 * they share one dialog with one field set per action
 * (INCIDENT_BRIEF_FIELDS_BY_ACTION). Only the fields for the chosen action are
 * submitted - the transform drops the rest - so neither action can overwrite
 * the other's brief with an empty string.
 */
export default function IncidentActionDialog({
  open,
  onOpenChange,
  action,
  submitUrl,
  limits,
  existingCount = 0,
  note,
}: IncidentActionDialogProps) {
  const copy = COPY[action];
  const fields = INCIDENT_BRIEF_FIELDS_BY_ACTION[action];
  const [uploads, setUploads] = useState<IncidentUploadItem[]>([]);

  const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm<IncidentActionForm>({
    cause: '',
    action_plan: '',
    escalation_brief: '',
    resolution_summary: '',
    media: [],
    media_captions: [],
  });

  const setBriefValue = (field: IncidentBriefFieldKey, value: string) => {
    setData(field, value);
  };

  const handleUploadsChange = (next: IncidentUploadItem[]) => {
    setUploads(next);
    setData({
      ...data,
      media: next.map((item) => item.file),
      media_captions: next.map((item) => item.caption),
    });
  };

  const close = () => {
    onOpenChange(false);
    reset();
    clearErrors();
    setUploads([]);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    // Only the fields this action owns are submitted, so escalating never
    // rewrites the resolution summary and vice versa. transform() is a form
    // method in Inertia v2, not a submit option.
    transform((form) => {
      const payload: Record<string, string | File[] | string[]> = {
        media: form.media,
        media_captions: form.media_captions,
      };

      fields.forEach((key) => {
        payload[key] = form[key] as string;
      });

      return payload;
    });

    post(submitUrl, { forceFormData: true, onSuccess: close });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{note ?? copy.note}</p>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-5">
            <IncidentBriefFields
              fields={fields}
              values={{
                cause: data.cause,
                action_plan: data.action_plan,
                escalation_brief: data.escalation_brief,
                resolution_summary: data.resolution_summary,
              }}
              errors={errors}
              onChange={setBriefValue}
              disabled={processing}
            />

            <IncidentMediaUploader
              items={uploads}
              onItemsChange={handleUploadsChange}
              limits={limits}
              existingCount={existingCount}
              label={`${action === 'escalate' ? 'Escalation' : 'Resolution'} evidence`}
              error={errors.media}
              disabled={processing}
            />

            <InputError message={errors.incident ?? errors.status} />
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={close} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              <IconMapper name={copy.icon} size={16} className="mr-2" />
              {processing ? 'Working...' : copy.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
