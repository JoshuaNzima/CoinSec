import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import { ROSTER_FIELD_CLASS } from '@/Components/Roster/rosterFields';
import { parseYmdLocal } from '@/utils/ymd';
import type { WeeklyDayKey, WeeklyDraftEntry, WeeklySite } from '@/Components/Roster/weeklyTypes';

// ===================================================================
// Bulk reliever week dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// Assigns one reliever to a site for every day of the week at once, leaving a
// day cleared when its select is left empty. Staged in the planner's draft.
//
// Ported from the legacy `@/Components/Modal` shell (design contract 8.14), with
// the `value={data.day_site_map[d] as any}` select made honest, and one more
// defect fixed: each day's label was built with
// `new Date(d).toLocaleDateString(...)`, and `d` is a `Y-m-d` string, so the
// browser read it as UTC midnight and named the previous weekday for any viewer
// west of Greenwich. `parseYmdLocal` reads it in the viewer's own zone.
// ===================================================================

export interface BulkReliefModalProps {
  open: boolean;
  onClose: () => void;
  guardId?: number;
  days: WeeklyDayKey[];
  /** The site each day already holds, which pre-fills the selects. */
  initialMap: Record<WeeklyDayKey, WeeklySite | null>;
  /** Every site. */
  sites: WeeklySite[];
  /** The sites this week's guards are actually on, for the "active" filter. */
  activeSites: WeeklySite[];
  planLocked: boolean;
  onStage: (entries: WeeklyDraftEntry[]) => void;
  onSaved: () => void;
}

/** The form's per-day site choice, `''` until one is made. */
type DaySiteMap = Record<WeeklyDayKey, number | ''>;

/** The map both the first render and every opening start from. */
function mapFromInitial(days: WeeklyDayKey[], initialMap: Record<WeeklyDayKey, WeeklySite | null>): DaySiteMap {
  return days.reduce<DaySiteMap>((map, day) => {
    map[day] = initialMap?.[day]?.id || '';
    return map;
  }, {});
}

export default function BulkReliefModal({
  open,
  onClose,
  guardId,
  days,
  initialMap,
  sites,
  activeSites,
  planLocked,
  onStage,
  onSaved,
}: BulkReliefModalProps) {
  const { data, setData, reset } = useForm<{
    guard_id: number | '';
    day_site_map: DaySiteMap;
  }>({
    guard_id: guardId ?? '',
    day_site_map: mapFromInitial(days, initialMap),
  });
  const [onlyActive, setOnlyActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setData({ guard_id: guardId ?? '', day_site_map: mapFromInitial(days, initialMap) });
    setOnlyActive(true);
  }, [days, guardId, initialMap, open, setData]);

  const visibleSites = onlyActive ? activeSites : sites;
  const ready = guardId !== undefined && !planLocked;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || guardId === undefined) return;

    // A day left empty clears whatever was there rather than leaving it alone,
    // which is what the week-long editor means by an empty select.
    const entries: WeeklyDraftEntry[] = days.map((day) => {
      const siteId = data.day_site_map[day];
      if (!siteId) return { guard_id: guardId, date: day, entry_type: 'site', delete: true };
      return { guard_id: guardId, date: day, entry_type: 'site', client_site_id: Number(siteId) };
    });

    onStage(entries);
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
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Assign reliever for the week</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <DialogBody className="grid gap-4">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={onlyActive}
                onChange={(event) => setOnlyActive(event.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Only show sites active this week</span>
            </label>

            {days.map((day) => (
              <div key={day} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-3">
                <Label htmlFor={`weekly-relief-day-${day}`} className="text-gray-600 dark:text-gray-300">
                  {parseYmdLocal(day).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                </Label>
                <div className="sm:col-span-2">
                  <select
                    id={`weekly-relief-day-${day}`}
                    className={ROSTER_FIELD_CLASS}
                    value={data.day_site_map[day] === '' ? '' : String(data.day_site_map[day])}
                    onChange={(event) =>
                      setData('day_site_map', {
                        ...data.day_site_map,
                        [day]: event.target.value ? Number(event.target.value) : '',
                      })
                    }
                  >
                    <option value="">—</option>
                    {visibleSites.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!ready}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
