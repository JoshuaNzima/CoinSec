import React, { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Label } from '@/Components/ui/label';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import IconMapper from '@/Components/IconMapper';
import { reliefBundleRoutes } from '../reliefBundleRoutes';
import GuardOptionPicker from './GuardOptionPicker';
import type { PatternGuardOption, PatternShiftTemplateOption, PatternSiteOption } from '../patternTypes';

const RELIEVER_PAGE_SIZE = 25;

interface ReliefBundleRow {
  id: number;
  name: string;
  reliever_guard_id: number;
  reliever_name: string | null;
  shift_time: PatternShiftTemplateOption | null;
  sites: PatternSiteOption[];
}

interface RelieverSiteSetupProps {
  relievers: PatternGuardOption[];
  sites: PatternSiteOption[];
  bundles: ReliefBundleRow[];
  shiftTemplates: PatternShiftTemplateOption[];
  canManage: boolean;
}

export default function RelieverSiteSetup({
  relievers,
  sites,
  bundles,
  shiftTemplates,
  canManage,
}: RelieverSiteSetupProps) {
  const [editing, setEditing] = useState<ReliefBundleRow | null>(null);
  const [open, setOpen] = useState(false);
  const [relieverId, setRelieverId] = useState<number | ''>('');
  const [scheduleShiftId, setScheduleShiftId] = useState<number | ''>('');
  const [siteIds, setSiteIds] = useState<number[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ReliefBundleRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const assignedRelieverIds = new Set(
    bundles
      .filter((bundle) => bundle.id !== editing?.id)
      .map((bundle) => bundle.reliever_guard_id),
  );
  const availableRelievers = relievers.filter((reliever) => !assignedRelieverIds.has(reliever.id));
  const filteredRelievers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return relievers.filter((reliever) =>
      `${reliever.name} ${reliever.employee_id ?? ''}`.toLocaleLowerCase().includes(query),
    );
  }, [relievers, search]);
  const lastPage = Math.max(1, Math.ceil(filteredRelievers.length / RELIEVER_PAGE_SIZE));
  const currentPage = Math.min(page, lastPage);
  const pagedRelievers = filteredRelievers.slice(
    (currentPage - 1) * RELIEVER_PAGE_SIZE,
    currentPage * RELIEVER_PAGE_SIZE,
  );
  const bundlesByReliever = useMemo(
    () => new Map(bundles.map((bundle) => [bundle.reliever_guard_id, bundle])),
    [bundles],
  );

  const close = () => {
    if (processing) return;
    setOpen(false);
    setEditing(null);
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!relieverId || !scheduleShiftId || siteIds.length === 0 || siteIds.length > 6) return;

    const guard = relievers.find((reliever) => reliever.id === Number(relieverId));
    if (!guard) return;

    const payload = {
      name: `Relief - ${guard.name}`,
      reliever_guard_id: Number(relieverId),
      schedule_shift_id: Number(scheduleShiftId),
      site_ids: siteIds,
    };
    setProcessing(true);
    const options = {
      preserveScroll: true,
      onSuccess: () => {
        setOpen(false);
        setEditing(null);
      },
      onError: (errors: Record<string, string>) => setFormError(Object.values(errors).join(' ')),
      onFinish: () => setProcessing(false),
    };

    if (editing) {
      router.put(reliefBundleRoutes.update(editing.id), payload, options);
    } else {
      router.post(reliefBundleRoutes.store(), payload, options);
    }
  };

  const confirmRemove = () => {
    if (!pendingDelete) return;
    setDeleting(true);
    router.delete(reliefBundleRoutes.destroy(pendingDelete.id), {
      preserveScroll: true,
      onSuccess: () => setPendingDelete(null),
      onFinish: () => setDeleting(false),
    });
  };

  const toggleSite = (siteId: number) => {
    setSiteIds((current) => {
      if (current.includes(siteId)) return current.filter((id) => id !== siteId);
      return current.length < 6 ? [...current, siteId] : current;
    });
  };

  const openNew = () => {
    setEditing(null);
    setRelieverId('');
    setScheduleShiftId('');
    setSiteIds([]);
    setFormError(null);
    setOpen(true);
  };

  const openForReliever = (guardId: number) => {
    setEditing(null);
    setRelieverId(guardId);
    setScheduleShiftId('');
    setSiteIds([]);
    setFormError(null);
    setOpen(true);
  };

  const openExisting = (bundle: ReliefBundleRow) => {
    setEditing(bundle);
    setRelieverId(bundle.reliever_guard_id);
    setScheduleShiftId(bundle.shift_time?.id ?? '');
    setSiteIds(bundle.sites.map((site) => site.id));
    setFormError(null);
    setOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Reliever sites</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Assign a day or night shift time and up to 6 sites to each reliever. This is a relief shift, not a standing roster.
            </p>
          </div>
          {canManage && (
            <Button type="button" onClick={openNew} disabled={availableRelievers.length === 0}>
              <IconMapper name="Plus" size={16} className="mr-2" />
              Assign sites
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {relievers.length > 0 && (
            <div className="pb-2">
              <label htmlFor="reliever-list-search" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Find reliever
              </label>
              <input
                id="reliever-list-search"
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search by name or employee ID"
                className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
                {filteredRelievers.length} of {relievers.length} active relievers
              </p>
            </div>
          )}
          {pagedRelievers.map((reliever) => {
            const bundle = bundlesByReliever.get(reliever.id);
            return (
              <div
                key={reliever.id}
                className="flex flex-col gap-3 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 dark:text-gray-100">{reliever.name}</p>
                  {bundle ? (
                    <>
                      <p className="mt-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                        {bundle.shift_time
                          ? `${bundle.shift_time.name} · ${bundle.shift_time.shift_type} · ${bundle.shift_time.start_time ?? '--:--'}–${bundle.shift_time.end_time ?? '--:--'}`
                          : 'Shift time not set'}
                      </p>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {bundle.sites.map((site) => site.name).join(', ')}
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">No sites assigned yet.</p>
                  )}
                </div>
                {canManage && <div className="flex shrink-0 gap-2">
                  {bundle ? (
                    <>
                      <Button type="button" variant="outline" onClick={() => openExisting(bundle)}>
                        Edit
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setPendingDelete(bundle)}>
                        Remove
                      </Button>
                    </>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => openForReliever(reliever.id)}>
                      Assign sites
                    </Button>
                  )}
                </div>}
              </div>
            );
          })}
          {relievers.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">No active relievers are available.</p>
          )}
          {relievers.length > 0 && filteredRelievers.length === 0 && (
            <p className="py-4 text-center text-sm text-gray-500 dark:text-gray-400">No relievers match your search.</p>
          )}
          <Pagination
            currentPage={currentPage}
            lastPage={lastPage}
            total={filteredRelievers.length}
            perPage={RELIEVER_PAGE_SIZE}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>

      {canManage && <Dialog open={open} onOpenChange={(next) => !next && close()}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit reliever sites' : 'Assign sites to a reliever'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save}>
            <DialogBody className="space-y-4">
              {formError && (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {formError}
                </p>
              )}
              <div className="space-y-2">
                <GuardOptionPicker
                  key={open ? 'reliever-picker-open' : 'reliever-picker-closed'}
                  id="reliever-site-guard"
                  label="Reliever"
                  options={editing ? relievers.filter((guard) => guard.id === editing.reliever_guard_id) : availableRelievers}
                  value={relieverId}
                  onChange={setRelieverId}
                  disabled={processing || Boolean(editing)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reliever-shift-time">Relief shift time</Label>
                <select
                  id="reliever-shift-time"
                  required
                  value={scheduleShiftId}
                  onChange={(event) => setScheduleShiftId(event.target.value ? Number(event.target.value) : '')}
                  disabled={processing}
                  className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                >
                  <option value="">Choose day or night shift time</option>
                  {shiftTemplates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name} · {template.shift_type} · {template.start_time ?? '--:--'}–{template.end_time ?? '--:--'}
                    </option>
                  ))}
                </select>
                {shiftTemplates.length === 0 && (
                  <p className="text-sm text-amber-700 dark:text-amber-400">Add an active shift time before assigning a reliever.</p>
                )}
              </div>

              <fieldset className="space-y-2">
                <legend className="flex w-full items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-200">
                  <span>Sites</span>
                  <span>{siteIds.length} / 6 selected</span>
                </legend>
                <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
                  {sites.map((site) => (
                    <label key={site.id} className="flex items-start gap-2 rounded-md border border-gray-200 p-2 text-sm dark:border-gray-700">
                      <input
                        type="checkbox"
                        checked={siteIds.includes(site.id)}
                        disabled={processing || (!siteIds.includes(site.id) && siteIds.length === 6)}
                        onChange={() => toggleSite(site.id)}
                        className="mt-0.5 rounded border-gray-300 dark:border-gray-600"
                      />
                      <span className="text-gray-800 dark:text-gray-200">{site.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close} disabled={processing}>Cancel</Button>
              <Button type="submit" disabled={processing || !relieverId || !scheduleShiftId || siteIds.length === 0 || siteIds.length > 6}>
                {processing ? 'Saving…' : 'Save site list'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>}
      {canManage && <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        title={`Remove ${pendingDelete?.reliever_name ?? 'this reliever'}'s site list?`}
        description="The saved site list will be removed. The reliever remains available for future assignments."
        confirmLabel="Remove site list"
        processing={deleting}
        onConfirm={confirmRemove}
      />}
    </>
  );
}
