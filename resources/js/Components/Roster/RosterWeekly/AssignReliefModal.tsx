import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS, toNumericField } from '@/Components/Roster/rosterFields';
import type { WeeklyDraftEntry, WeeklySite } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Assign reliever dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Puts one reliever on one site for one day, with an optional note, by staging
// the change in the planner's draft.
//
// Ported from the legacy `@/Components/Modal` shell (design contract 8.14), with
// the same `as any` select removed and the duplicated `DraftEntry` replaced by
// the cluster's `WeeklyDraftEntry`.
// ===================================================================

export interface AssignReliefModalProps {
  open: boolean;
  onClose: () => void;
  guardId?: number;
  date?: string;
  /** The site the day currently holds, which is what Clear removes. */
  initialSiteId?: number;
  sites: WeeklySite[];
  planLocked: boolean;
  onStage: (entry: WeeklyDraftEntry) => void;
  onSaved: () => void;
}

export default function AssignReliefModal({
  open,
  onClose,
  guardId,
  date,
  initialSiteId,
  sites,
  planLocked,
  onStage,
  onSaved,
}: AssignReliefModalProps) {
  const { data, setData, reset } = useForm<{
    guard_id: number | '';
    client_site_id: number | '';
    date: string;
    notes: string;
  }>({
    guard_id: guardId ?? '',
    client_site_id: initialSiteId ?? '',
    date: date ?? '',
    notes: '',
  });

  useEffect(() => {
    if (!open) return;
    setData({
      guard_id: guardId ?? '',
      client_site_id: initialSiteId ?? '',
      date: date ?? '',
      notes: '',
    });
  }, [date, guardId, initialSiteId, open, setData]);

  const ready = data.guard_id !== '' && data.client_site_id !== '' && data.date !== '' && !planLocked;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) return;

    onStage({
      guard_id: Number(data.guard_id),
      date: data.date,
      entry_type: 'site',
      client_site_id: Number(data.client_site_id),
      notes: data.notes.trim() === '' ? undefined : data.notes,
    });

    reset();
    onSaved();
  };

  const handleClear = () => {
    if (planLocked || !guardId || !date) return;

    onStage({ guard_id: guardId, date, entry_type: 'site', delete: true });
    reset();
    onSaved();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="md">
        <DialogHeader>
          <DialogTitle>Assign reliever</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="grid gap-4">
            <div>
              <Label htmlFor="weekly-relief-date">Date</Label>
              <Input
                id="weekly-relief-date"
                type="date"
                value={data.date}
                onChange={(event) => setData('date', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="weekly-relief-site">Site</Label>
              <select
                id="weekly-relief-site"
                className={ROSTER_FIELD_CLASS}
                value={data.client_site_id === '' ? '' : String(data.client_site_id)}
                onChange={(event) => setData('client_site_id', toNumericField(event.target.value))}
              >
                <option value="">Select a site</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="weekly-relief-notes">Notes</Label>
              <Input
                id="weekly-relief-notes"
                value={data.notes}
                placeholder="Optional"
                onChange={(event) => setData('notes', event.target.value)}
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            {initialSiteId ? (
              <Button type="button" variant="secondary" onClick={handleClear} disabled={planLocked}>
                Clear
              </Button>
            ) : null}
            <Button type="submit" disabled={!ready}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
