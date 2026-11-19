import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { safeRoute } from '@/utils/route';
import { LEAD_STAGES, stageLabel } from './stageMeta';
import type { CampaignOption, LeadRow } from './types';

/**
 * Create / edit dialog for a lead.
 *
 * The source, stage and campaign fields are native-overlay `Select`s rather
 * than free-text inputs, so a saved value is always one the scorer and the
 * pipeline understand. Score is deliberately optional: leaving it blank asks
 * the backend to apply the automatic score instead of recording a zero.
 */

/** Sentinel for the nullable selects, because a native option cannot be `''`. */
const NONE = '__none__';

interface LeadFormData {
  name: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  /** Kept as a string so the input can be genuinely blank. */
  score: string;
  campaign_id: string;
  notes: string;
}

interface LeadFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaigns: CampaignOption[];
  sources: string[];
  statuses: string[];
  /** Present when editing; absent when creating. */
  lead?: LeadRow;
}

export function LeadFormDialog({ open, onOpenChange, campaigns, sources, statuses, lead }: LeadFormDialogProps) {
  const isEdit = Boolean(lead);

  // A legacy lead can carry a source or campaign that is no longer offered, so
  // the current value is merged into the options rather than dropped.
  const sourceOptions = React.useMemo(() => {
    const list = [...sources];
    if (lead?.source && !list.includes(lead.source)) list.unshift(lead.source);

    return list;
  }, [sources, lead?.source]);

  const campaignOptions = React.useMemo(() => {
    const list = [...campaigns];
    if (lead?.campaign_id && lead.campaign && !list.some((c) => c.id === lead.campaign_id)) {
      list.unshift({ id: lead.campaign_id, name: lead.campaign });
    }

    return list;
  }, [campaigns, lead?.campaign_id, lead?.campaign]);

  const stageOptions = React.useMemo(() => {
    const list = [...statuses];
    if (lead?.status && !list.includes(lead.status)) list.unshift(lead.status);

    return list.length > 0 ? list : [...LEAD_STAGES];
  }, [statuses, lead?.status]);

  const { data, setData, post, put, processing, errors, reset } = useForm<LeadFormData>({
    name: lead?.name ?? '',
    email: lead?.email ?? '',
    phone: lead?.phone ?? '',
    source: lead?.source ?? '',
    status: lead?.status ?? stageOptions[0] ?? 'new',
    score: lead?.score === null || lead?.score === undefined ? '' : String(lead.score),
    campaign_id: lead?.campaign_id ? String(lead.campaign_id) : NONE,
    notes: lead?.notes ?? '',
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();

    const payload = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      source: data.source || null,
      status: data.status,
      score: data.score === '' ? null : Number(data.score),
      campaign_id: data.campaign_id === NONE ? null : Number(data.campaign_id),
      notes: data.notes || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (lead) {
      put(safeRoute('admin.marketing.leads.update', lead.id), options);
    } else {
      post(safeRoute('admin.marketing.leads.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name={isEdit ? 'Pencil' : 'UserPlus'} size={20} className="text-coin-500" />
            {isEdit ? `Edit lead` : 'New lead'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lead-name">
                  Name <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="lead-name"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  placeholder="Prospect or company name"
                  autoComplete="off"
                />
                {errors.name ? <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-email">Email</Label>
                <Input
                  id="lead-email"
                  type="email"
                  value={data.email}
                  onChange={(e) => setData('email', e.target.value)}
                  placeholder="name@example.com"
                />
                {errors.email ? <p className="text-sm text-red-600 dark:text-red-400">{errors.email}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-phone">Phone</Label>
                <Input
                  id="lead-phone"
                  value={data.phone}
                  onChange={(e) => setData('phone', e.target.value)}
                  placeholder="0991 234 567"
                />
                {errors.phone ? <p className="text-sm text-red-600 dark:text-red-400">{errors.phone}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-source">Source</Label>
                <Select value={data.source} onValueChange={(value) => setData('source', value)}>
                  <SelectTrigger id="lead-source" />
                  <SelectContent>
                    <SelectItem value={NONE}>Not specified</SelectItem>
                    {sourceOptions.map((source) => (
                      <SelectItem key={source} value={source}>
                        {source}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-status">
                  Stage <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="lead-status" />
                  <SelectContent>
                    {stageOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {stageLabel(status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-score">Score</Label>
                <Input
                  id="lead-score"
                  type="number"
                  min={0}
                  max={100}
                  value={data.score}
                  onChange={(e) => setData('score', e.target.value)}
                  placeholder="Automatic"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Leave blank to score automatically from source, contact details, campaign and stage.
                </p>
                {errors.score ? <p className="text-sm text-red-600 dark:text-red-400">{errors.score}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-campaign">Campaign</Label>
                <Select value={data.campaign_id} onValueChange={(value) => setData('campaign_id', value)}>
                  <SelectTrigger id="lead-campaign" />
                  <SelectContent>
                    <SelectItem value={NONE}>None</SelectItem>
                    {campaignOptions.map((campaign) => (
                      <SelectItem key={campaign.id} value={String(campaign.id)}>
                        {campaign.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.campaign_id ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.campaign_id}</p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lead-notes">Notes</Label>
                <Textarea
                  id="lead-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Requirements discussed, budget indication, next step"
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Create lead'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default LeadFormDialog;
