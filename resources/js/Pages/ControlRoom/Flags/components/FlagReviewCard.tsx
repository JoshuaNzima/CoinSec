import React from 'react';
import { router, useForm } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Textarea } from '@/Components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Label } from '@/Components/ui/label';
import IconMapper from '@/Components/IconMapper';
import { flagRoutes } from '../flagRoutes';
import { flagStatusLabel } from '../flagDisplay';
import type { FlagReviewValues, FlagRow, FlagStatus } from '../flagTypes';

// ===================================================================
// Flag review card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The reviewer's half of the detail view: the status select, the notes box and
// the three one-click transitions. The old body kept two copies of it - one in
// `Show.tsx`, one in the unreferenced `ReviewFlagModal.tsx` - and both spelled
// four raw `route` calls inline. It is one component now, routing through
// `flagRoutes`, and it owns the form so a dialog can mount it directly.
// ===================================================================

/** The three terminal statuses a reviewer may move a flag to. */
const REVIEW_STATUSES: FlagStatus[] = ['under_review', 'resolved', 'dismissed'];

export interface FlagReviewCardProps {
  flag: FlagRow;
  /** Called after any review action succeeds, so a host dialog can close itself. */
  onUpdated?: () => void;
}

export default function FlagReviewCard({ flag, onUpdated }: FlagReviewCardProps) {
  const { data, setData, patch, processing } = useForm<FlagReviewValues>({
    status: flag.status,
    review_notes: flag.review_notes ?? '',
  });

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    patch(flagRoutes.update(flag.id), { onSuccess: () => onUpdated?.() });
  };

  const acknowledgeFlag = () => router.post(flagRoutes.acknowledge(flag.id), {}, { onSuccess: () => onUpdated?.() });
  const escalateFlag = () => router.post(flagRoutes.escalate(flag.id), {}, { onSuccess: () => onUpdated?.() });
  const resolveFlag = () => router.post(flagRoutes.resolve(flag.id), {}, { onSuccess: () => onUpdated?.() });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="ClipboardCheck" size={20} className="text-coin-500" />
          Review Flag
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="flag-review-status">Update status</Label>
            <Select value={data.status} onValueChange={(value) => setData('status', value as FlagStatus)}>
              <SelectTrigger id="flag-review-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REVIEW_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {flagStatusLabel(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="flag-review-notes">Review notes</Label>
            <Textarea
              id="flag-review-notes"
              value={data.review_notes}
              onChange={(event) => setData('review_notes', event.target.value)}
              rows={4}
              placeholder="Add your review notes..."
            />
          </div>

          <Button type="submit" className="w-full gap-1" disabled={processing}>
            <IconMapper name="ClipboardCheck" size={16} />
            Update Flag
          </Button>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Button type="button" variant="outline" onClick={acknowledgeFlag} className="gap-1">
              <IconMapper name="Eye" size={16} />
              Acknowledge
            </Button>
            <Button type="button" variant="outline" onClick={escalateFlag} className="gap-1">
              <IconMapper name="ArrowUpRight" size={16} />
              Escalate
            </Button>
            <Button type="button" onClick={resolveFlag} className="gap-1">
              <IconMapper name="CheckCircle" size={16} />
              Resolve
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
