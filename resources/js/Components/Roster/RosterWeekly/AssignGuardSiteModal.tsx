import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS, toNumericField } from '@/Components/Roster/rosterFields';
import type { WeeklyDraftEntry, WeeklySite } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Assign site dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Assigns one guard to one site on one day, by staging the change in the
// planner's draft, and clears a standing assignment the same way.
//
// Ported from the legacy `@/Components/Modal` shell (design contract 8.14), and
// its select no longer needs `value={data.client_site_id as any}`: an HTML
// select genuinely holds `''` or a number, which is what the form holds now, so
// the cast is gone rather than hidden (core 1.1).
// ===================================================================

export interface AssignGuardSiteModalProps {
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

export default function AssignGuardSiteModal({
  open,
  onClose,
  guardId,
  date,
  initialSiteId,
  sites,
  planLocked,
  onStage,
  onSaved,
}: AssignGuardSiteModalProps) {
  const { data, setData, reset } = useForm<{
    guard_id: number | '';
    client_site_id: number | '';
    date: string;
  }>({
    guard_id: guardId ?? '',
    client_site_id: initialSiteId ?? '',
    date: date ?? '',
  });

  useEffect(() => {
    if (!open) return;
    setData({
      guard_id: guardId ?? '',
      client_site_id: initialSiteId ?? '',
      date: date ?? '',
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
          <DialogTitle>Assign site</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="grid gap-4">
            <div>
              <Label htmlFor="weekly-assign-date">Date</Label>
              <Input
                id="weekly-assign-date"
                type="date"
                value={data.date}
                onChange={(event) => setData('date', event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="weekly-assign-site">Site</Label>
              <select
                id="weekly-assign-site"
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
