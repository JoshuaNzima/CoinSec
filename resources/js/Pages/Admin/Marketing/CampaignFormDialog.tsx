import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import { campaignStatusMeta, channelLabel } from './campaignMeta';
import type { Campaign } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a marketing campaign.
 *
 * One component serves both, because the fields and the validation are
 * identical - only the verb and the endpoint differ. `end_date` is checked
 * against `start_date` on the client as well as on the server, so the user is
 * told before the round trip.
 */

/** Sentinel for the nullable channel select, because an option cannot be `''`. */
const NONE = '__none__';

interface CampaignFormData {
  name: string;
  channel: string;
  budget: string;
  status: string;
  start_date: string;
  end_date: string;
  target_audience: string;
  objective: string;
  notes: string;
}

interface CampaignFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  channels: string[];
  statuses: string[];
  /** Present when editing; absent when creating. */
  campaign?: Campaign;
}

export function CampaignFormDialog({ open, onOpenChange, channels, statuses, campaign }: CampaignFormDialogProps) {
  const isEdit = Boolean(campaign);

  const channelOptions = React.useMemo(() => {
    const list = [...channels];
    if (campaign?.channel && !list.includes(campaign.channel)) list.unshift(campaign.channel);

    return list;
  }, [channels, campaign?.channel]);

  const { data, setData, post, put, processing, errors, reset } = useForm<CampaignFormData>({
    name: campaign?.name ?? '',
    channel: campaign?.channel ?? NONE,
    budget: campaign?.budget === null || campaign?.budget === undefined ? '' : String(campaign.budget),
    status: campaign?.status ?? statuses[0] ?? 'planned',
    start_date: campaign?.start_date ? campaign.start_date.slice(0, 10) : '',
    end_date: campaign?.end_date ? campaign.end_date.slice(0, 10) : '',
    target_audience: campaign?.target_audience ?? '',
    objective: campaign?.objective ?? '',
    notes: campaign?.notes ?? '',
  });

  const datesReversed = Boolean(data.start_date && data.end_date && data.end_date < data.start_date);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (datesReversed) return;

    const payload = {
      name: data.name,
      channel: data.channel === NONE ? null : data.channel,
      budget: data.budget === '' ? null : Number(data.budget),
      status: data.status,
      start_date: data.start_date || null,
      end_date: data.end_date || null,
      target_audience: data.target_audience || null,
      objective: data.objective || null,
      notes: data.notes || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (campaign) {
      put(safeRoute('admin.marketing.campaigns.update', campaign.id), options);
    } else {
      post(safeRoute('admin.marketing.campaigns.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="Megaphone" size={20} className="text-coin-500" />
            {isEdit ? 'Edit campaign' : 'New campaign'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="campaign-name">
                  Name <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="campaign-name"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  placeholder="e.g. Q4 SME awareness drive"
                  autoComplete="off"
                />
                {errors.name ? <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-channel">Channel</Label>
                <Select value={data.channel} onValueChange={(value) => setData('channel', value)}>
                  <SelectTrigger id="campaign-channel" />
                  <SelectContent>
                    <SelectItem value={NONE}>Not specified</SelectItem>
                    {channelOptions.map((channel) => (
                      <SelectItem key={channel} value={channel}>
                        {channelLabel(channel)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.channel ? <p className="text-sm text-red-600 dark:text-red-400">{errors.channel}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-status">
                  Status <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="campaign-status" />
                  <SelectContent>
                    {statuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {campaignStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-budget">Budget (MWK)</Label>
                <Input
                  id="campaign-budget"
                  type="number"
                  min={0}
                  step="1"
                  value={data.budget}
                  onChange={(e) => setData('budget', e.target.value)}
                  placeholder="0"
                />
                {errors.budget ? <p className="text-sm text-red-600 dark:text-red-400">{errors.budget}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-start">Start date</Label>
                <Input
                  id="campaign-start"
                  type="date"
                  value={data.start_date}
                  onChange={(e) => setData('start_date', e.target.value)}
                />
                {errors.start_date ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.start_date}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-end">End date</Label>
                <Input
                  id="campaign-end"
                  type="date"
                  value={data.end_date}
                  min={data.start_date || undefined}
                  onChange={(e) => setData('end_date', e.target.value)}
                />
                {datesReversed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">End date cannot be before the start date.</p>
                ) : null}
                {errors.end_date ? <p className="text-sm text-red-600 dark:text-red-400">{errors.end_date}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campaign-audience">Target audience</Label>
                <Input
                  id="campaign-audience"
                  value={data.target_audience}
                  onChange={(e) => setData('target_audience', e.target.value)}
                  placeholder="e.g. SMEs in Lilongwe"
                />
                {errors.target_audience ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.target_audience}</p>
                ) : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="campaign-objective">Objective</Label>
                <Textarea
                  id="campaign-objective"
                  rows={2}
                  value={data.objective}
                  onChange={(e) => setData('objective', e.target.value)}
                  placeholder="e.g. Book 10 qualified site surveys"
                />
                {errors.objective ? <p className="text-sm text-red-600 dark:text-red-400">{errors.objective}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="campaign-notes">Notes</Label>
                <Textarea
                  id="campaign-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || datesReversed}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Create campaign'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default CampaignFormDialog;
