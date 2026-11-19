import React from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { zoneRoutes } from '../zoneRoutes';
import ZoneBoundaryEditor from './ZoneBoundaryEditor';
import type { ZoneCommanderOption, ZoneFormData, ZoneRow, ZoneSiteOption, ZoneStatus } from '../../types';

const FIELD_CLASS =
  'mt-1 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800';
const LABEL_CLASS = 'block text-sm font-medium text-gray-700 dark:text-gray-200';

/** The form's starting values for a create (null) or an edit. */
function initialFormData(zone: ZoneRow | null, sites: ZoneSiteOption[]): ZoneFormData {
  if (!zone) {
    return {
      name: '',
      code: '',
      description: '',
      status: 'active',
      target_sites_count: 0,
      boundary: null,
      commander_id: null,
      site_ids: [],
    };
  }

  return {
    name: zone.name,
    code: zone.code,
    description: zone.description ?? '',
    status: zone.status,
    target_sites_count: zone.target_sites_count ?? 0,
    boundary: zone.boundary ?? null,
    commander_id: zone.commander_id ?? null,
    site_ids: sites.filter((site) => site.zone_id === zone.id).map((site) => site.id),
  };
}

/**
 * The create / edit zone dialog.
 *
 * It owns the form so the page keeps only the open/closed state: `zone` is the
 * row being edited or `null` for a create, and the fields are re-seeded from it
 * whenever the dialog opens, so a create after an edit never inherits the
 * edited row's values.
 */
export default function ZoneFormDialog({
  open,
  zone,
  commanders,
  sites,
  onClose,
}: {
  open: boolean;
  zone: ZoneRow | null;
  commanders: ZoneCommanderOption[];
  sites: ZoneSiteOption[];
  onClose: () => void;
}) {
  const { data, setData, post, put, processing, errors, clearErrors } = useForm<ZoneFormData>(
    initialFormData(zone, sites),
  );

  React.useEffect(() => {
    if (!open) return;
    setData(initialFormData(zone, sites));
    clearErrors();
    // Re-seed only when the dialog opens or the target zone changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, zone]);

  const toggleSite = (siteId: number) => {
    const next = new Set<number>(data.site_ids);
    if (next.has(siteId)) next.delete(siteId);
    else next.add(siteId);
    setData('site_ids', Array.from(next));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const options = { onSuccess: () => onClose() };
    if (zone) {
      put(zoneRoutes.update(zone.id), options);
    } else {
      post(zoneRoutes.store(), options);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="600px">
        <DialogHeader>
          <DialogTitle>{zone ? 'Edit Zone' : 'Add Zone'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className={LABEL_CLASS}>Name</label>
                <input value={data.name} onChange={(e) => setData('name', e.target.value)} className={FIELD_CLASS} />
                {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className={LABEL_CLASS}>Status</label>
                <select
                  value={data.status}
                  onChange={(e) => setData('status', e.target.value as ZoneStatus)}
                  className={FIELD_CLASS}
                >
                  <option value="active">Active</option>
                  <option value="understaffed">Understaffed</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {zone && (
                <div>
                  <label className={LABEL_CLASS}>Calculated Required Guards</label>
                  <div className="mt-1 text-sm text-gray-700 dark:text-gray-200">
                    {zone.required_guard_count ?? 0} (derived from active sites)
                  </div>
                </div>
              )}

              <div>
                <label className={LABEL_CLASS}>Zone Commander</label>
                <select
                  value={data.commander_id ?? ''}
                  onChange={(e) => setData('commander_id', e.target.value ? Number(e.target.value) : null)}
                  className={FIELD_CLASS}
                >
                  <option value="">Select commander</option>
                  {commanders.map((commander) => (
                    <option key={commander.id} value={commander.id}>
                      {commander.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={LABEL_CLASS}>Target Sites</label>
                <input
                  type="number"
                  value={data.target_sites_count}
                  onChange={(e) => setData('target_sites_count', Number(e.target.value))}
                  className={FIELD_CLASS}
                />
                {errors.target_sites_count && (
                  <p className="text-sm text-red-600 mt-1">{errors.target_sites_count}</p>
                )}
              </div>

              <div>
                <label className={LABEL_CLASS}>Description</label>
                <textarea
                  value={data.description}
                  onChange={(e) => setData('description', e.target.value)}
                  className={FIELD_CLASS}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <label className={LABEL_CLASS}>Zone Boundary</label>
                <ZoneBoundaryEditor
                  boundary={data.boundary ?? []}
                  onChange={(boundary) => setData('boundary', boundary.length > 0 ? boundary : null)}
                />
                {errors.boundary && <p className="text-sm text-red-600">{errors.boundary}</p>}
              </div>

              <div>
                <label className={LABEL_CLASS}>Add Sites to Zone</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-auto border rounded p-2">
                  {sites.map((site) => (
                    <label key={site.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={data.site_ids.includes(site.id)}
                        onChange={() => toggleSite(site.id)}
                      />
                      <span>{site.name}</span>
                      {site.zone_id && site.zone_id !== zone?.id && (
                        <span className="text-xs text-gray-500">(In zone {site.zone_id})</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={processing}>
                {zone ? 'Save Changes' : 'Create Zone'}
              </Button>
            </div>
          </DialogBody>
        </form>
      </DialogContent>
    </Dialog>
  );
}
