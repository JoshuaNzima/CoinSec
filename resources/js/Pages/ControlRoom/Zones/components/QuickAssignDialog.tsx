import React from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { zoneRoutes } from '../zoneRoutes';
import type { ZoneAssignmentFormData, ZoneGuardOption, ZoneRow, ZoneSiteOption } from '../../types';

const FIELD_CLASS = 'w-full border rounded-md p-2 bg-white dark:bg-gray-800 dark:border-gray-600';

/** Today, as the date input's default value. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * The "Quick Assign" dialog on the zones index.
 *
 * It assigns one active guard to one of the zone's own sites without leaving
 * the list, which is the same write the full assign page makes - both post to
 * `control-room.zones.assignments.store`. `zone` doubles as the open flag: a
 * null zone closes the dialog.
 */
export default function QuickAssignDialog({
  zone,
  guards,
  sites,
  onClose,
}: {
  zone: ZoneRow | null;
  guards: ZoneGuardOption[];
  sites: ZoneSiteOption[];
  onClose: () => void;
}) {
  const { data, setData, post, processing, errors, reset, clearErrors } = useForm<ZoneAssignmentFormData>({
    guard_id: '',
    client_site_id: '',
    start_date: today(),
  });

  React.useEffect(() => {
    if (!zone) return;
    setData({ guard_id: '', client_site_id: '', start_date: today() });
    clearErrors();
    // Re-seed each time a zone is opened for quick assignment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zone]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!zone) return;
    post(zoneRoutes.storeAssignment(zone.id), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const assignableSites = sites.filter((site) => site.zone_id === zone?.id);

  return (
    <Dialog
      open={!!zone}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="520px">
        <DialogHeader>
          <DialogTitle>Quick Assign{zone ? ` • ${zone.name}` : ''}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Guard</label>
              <select
                value={data.guard_id}
                onChange={(e) => setData('guard_id', e.target.value)}
                className={FIELD_CLASS}
              >
                <option value="">Select guard</option>
                {guards.map((guard) => (
                  <option key={guard.id} value={guard.id}>
                    {guard.name}
                  </option>
                ))}
              </select>
              {errors.guard_id && <p className="text-sm text-red-600 mt-1">{errors.guard_id}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Site</label>
              <select
                value={data.client_site_id}
                onChange={(e) => setData('client_site_id', e.target.value)}
                className={FIELD_CLASS}
              >
                <option value="">Select site</option>
                {assignableSites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
              {errors.client_site_id && <p className="text-sm text-red-600 mt-1">{errors.client_site_id}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input
                type="date"
                value={data.start_date}
                onChange={(e) => setData('start_date', e.target.value)}
                className={FIELD_CLASS}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                Assign
              </Button>
            </div>
          </DialogBody>
        </form>
      </DialogContent>
    </Dialog>
  );
}
