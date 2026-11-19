import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { campaignStatusMeta, channelLabel, formatBudget, formatCampaignRange } from './campaignMeta';
import type { Campaign } from './types';

/**
 * Read-only detail sheet for a campaign.
 *
 * The list carries only enough to identify a campaign, so this is what an
 * officer opens to read the objective and audience before reporting on it.
 * It renders what it was given rather than re-fetching, so it cannot show a
 * spinner over fields that are already in the payload.
 */
interface CampaignDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campaign: Campaign | null;
  onEdit: (campaign: Campaign) => void;
}

/** A labelled field row, so every line in the sheet keeps the same rhythm. */
function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="mt-0.5 text-sm text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  );
}

export function CampaignDetailDialog({ open, onOpenChange, campaign, onEdit }: CampaignDetailDialogProps) {
  if (!campaign) return null;

  const status = campaignStatusMeta(campaign.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <IconMapper name="Megaphone" size={20} className="text-coin-500" />
            <span>{campaign.name}</span>
            <Badge variant={status.badge}>{status.label}</Badge>
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Detail label="Channel" value={channelLabel(campaign.channel)} />
            <Detail label="Budget" value={formatBudget(campaign.budget)} />
            <Detail label="Dates" value={formatCampaignRange(campaign)} />
            <Detail label="Target audience" value={campaign.target_audience || 'Not set'} />
          </div>

          <Detail
            label="Objective"
            value={
              campaign.objective ? (
                <span className="block whitespace-pre-wrap rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-900/60">
                  {campaign.objective}
                </span>
              ) : (
                'Not set'
              )
            }
          />

          <Detail
            label="Notes"
            value={
              campaign.notes ? (
                <span className="block whitespace-pre-wrap rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-900/60">
                  {campaign.notes}
                </span>
              ) : (
                'No notes'
              )
            }
          />
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" onClick={() => onEdit(campaign)}>
            <IconMapper name="Pencil" size={16} className="mr-2" />
            Edit campaign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default CampaignDetailDialog;
