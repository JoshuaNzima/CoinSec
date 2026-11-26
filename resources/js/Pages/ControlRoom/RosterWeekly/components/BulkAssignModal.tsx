import React, { useEffect, useState } from 'react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS } from '@/Components/Roster/rosterFields';
import { parseYmdLocal } from '@/utils/ymd';
import type { WeeklyDayKey, WeeklyDraftEntry, WeeklySite } from '@/Components/Roster/weeklyTypes';

export interface BulkAssignModalProps {
  open: boolean;
  onClose: () => void;
  guardIds: number[];
  days: WeeklyDayKey[];
  sites: WeeklySite[];
  onStage: (entries: WeeklyDraftEntry[]) => void;
  onSaved: () => void;
}

export default function BulkAssignModal({
  open,
  onClose,
  guardIds,
  days,
  sites,
  onStage,
  onSaved,
}: BulkAssignModalProps) {
  const [siteId, setSiteId] = useState<number | ''>('');
  const [selectedDays, setSelectedDays] = useState<WeeklyDayKey[]>([]);

  useEffect(() => {
    if (!open) return;
    setSiteId('');
    setSelectedDays(days);
  }, [days, open]);

  const toggleDay = (day: WeeklyDayKey) => {
    setSelectedDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day],
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!siteId || guardIds.length === 0 || selectedDays.length === 0) return;

    onStage(
      guardIds.flatMap((guardId) =>
        selectedDays.map((date) => ({
          guard_id: guardId,
          date,
          entry_type: 'site' as const,
          client_site_id: Number(siteId),
        })),
      ),
    );
    onSaved();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Assign selected guards</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Assign {guardIds.length} selected guard{guardIds.length === 1 ? '' : 's'} to one site on the chosen
              days. These assignments replace existing entries on those days and are staged in the weekly draft.
            </p>

            <div className="space-y-2">
              <Label htmlFor="bulk-weekly-site">Site</Label>
              <select
                id="bulk-weekly-site"
                required
                value={siteId === '' ? '' : String(siteId)}
                onChange={(event) => setSiteId(event.target.value ? Number(event.target.value) : '')}
                className={ROSTER_FIELD_CLASS}
              >
                <option value="">Select a site</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-700 dark:text-gray-200">Days to assign</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {days.map((day) => (
                  <label key={day} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={selectedDays.includes(day)}
                      onChange={() => toggleDay(day)}
                      className="rounded border-gray-300 dark:border-gray-600"
                    />
                    {parseYmdLocal(day).toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </label>
                ))}
              </div>
            </fieldset>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!siteId || selectedDays.length === 0 || guardIds.length === 0}>
              Stage assignments
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
