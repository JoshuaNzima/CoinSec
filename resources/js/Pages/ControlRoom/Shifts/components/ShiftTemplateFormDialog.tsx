import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { ShiftFormData, ShiftSiteOption, ShiftSupervisorOption, ShiftTemplateRow } from '../../types';
import { formatShiftClock } from '../shiftDisplay';
import { shiftRoutes } from '../shiftRoutes';

/** The three statuses a template may carry, as the edit select offers them. */
const TEMPLATE_STATUSES: { value: NonNullable<ShiftFormData['status']>; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'completed', label: 'Completed' },
];

/** What a brand-new template opens on. */
const BLANK_TEMPLATE: ShiftFormData = {
  name: '',
  shift_type: 'day',
  start_time: '06:00',
  end_time: '18:00',
  description: '',
  supervisor_id: '',
  sites: [],
  required_guards: null,
  status: 'active',
  is_global: false,
};

const FIELD_CLASS =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';
const LABEL_CLASS = 'mb-1 block text-sm font-medium text-gray-900 dark:text-gray-100';

/**
 * The create/edit form for a shift template.
 *
 * One dialog serves both because the two forms are the same form: the only
 * differences are which endpoint it posts to and that a create has no status
 * yet (the controller stamps `active`). Keeping them together is what stops the
 * create and the edit from drifting apart field by field.
 *
 * `required_guards` is the one field the operator usually should not have to
 * work out: for a real (non-general) template the form asks
 * `shifts.required-guards` how many guards are currently assigned to the chosen
 * sites and offers that number, but never fills it in behind the operator's
 * back - an explicit "Use suggested" keeps the suggestion visible and the
 * decision theirs. A failed suggestion is silent: the field still works.
 */
export default function ShiftTemplateFormDialog({
  open,
  onClose,
  template,
  supervisors,
  sites,
}: {
  open: boolean;
  onClose: () => void;
  /** The template being edited, or null to create a new one. */
  template: ShiftTemplateRow | null;
  supervisors: ShiftSupervisorOption[];
  sites: ShiftSiteOption[];
}) {
  const form = useForm<ShiftFormData>({ ...BLANK_TEMPLATE });
  const { data, setData, post, put, processing, errors, clearErrors } = form;

  const [suggestedGuards, setSuggestedGuards] = useState<number | null>(null);
  const [suggesting, setSuggesting] = useState(false);

  const isEditing = template !== null;

  // Seed the form each time the dialog opens, so a cancelled edit never leaks
  // into the next one.
  useEffect(() => {
    if (!open) return;
    setSuggestedGuards(null);
    clearErrors();
    if (template) {
      setData({
        name: template.name,
        shift_type: template.shift_type ?? 'day',
        start_time: formatShiftClock(template.start_time),
        end_time: formatShiftClock(template.end_time),
        description: template.description ?? '',
        supervisor_id: template.supervisor_id ?? '',
        sites: template.sites ?? [],
        required_guards: template.required_guards ?? null,
        status: template.status ?? 'active',
        is_global: Boolean(template.is_global),
      });
      return;
    }
    setData({ ...BLANK_TEMPLATE });
    // The form object is rebuilt on every render; `open` and `template` are the
    // only inputs that should reseed it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, template]);

  const siteKey = data.sites.join(',');

  // Ask the server what the chosen sites currently need. Silent on failure.
  useEffect(() => {
    if (!open || data.is_global || data.sites.length === 0) {
      setSuggestedGuards(null);
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams();
    data.sites.forEach((siteId) => params.append('sites[]', String(siteId)));

    setSuggesting(true);
    fetch(`${shiftRoutes.requiredGuards()}?${params.toString()}`, {
      headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { required_guards?: number } | null) => {
        if (!cancelled) setSuggestedGuards(payload?.required_guards ?? null);
      })
      .catch(() => {
        if (!cancelled) setSuggestedGuards(null);
      })
      .finally(() => {
        if (!cancelled) setSuggesting(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data.is_global, siteKey]);

  const toggleSite = (siteId: number) => {
    setData('sites', data.sites.includes(siteId) ? data.sites.filter((id) => id !== siteId) : [...data.sites, siteId]);
  };

  const setGeneral = (isGeneral: boolean) => {
    setData({ ...data, is_global: isGeneral, sites: isGeneral ? [] : data.sites });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const options = { preserveScroll: true, onSuccess: () => onClose() };
    if (template) {
      put(shiftRoutes.update(template.id), options);
      return;
    }
    post(shiftRoutes.store(), options);
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="2xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Clock" size={20} className="text-coin-600 dark:text-coin-400" />
          {isEditing ? `Edit "${template?.name}"` : 'New shift template'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
          aria-label="Close"
        >
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <form onSubmit={submit} className="space-y-4 bg-white px-6 py-4 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={LABEL_CLASS} htmlFor="template-name">
              Name
            </label>
            <input
              id="template-name"
              className={FIELD_CLASS}
              value={data.name}
              onChange={(event) => setData('name', event.target.value)}
              placeholder="e.g. Day shift"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="template-start">
              Start time
            </label>
            <input
              id="template-start"
              type="time"
              className={FIELD_CLASS}
              value={data.start_time}
              onChange={(event) => setData('start_time', event.target.value)}
            />
            {errors.start_time && <p className="mt-1 text-xs text-red-600">{errors.start_time}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS} htmlFor="template-type">
              Shift type
            </label>
            <select
              id="template-type"
              className={FIELD_CLASS}
              value={data.shift_type}
              onChange={(event) => setData('shift_type', event.target.value as ShiftFormData['shift_type'])}
            >
              <option value="day">Day</option>
              <option value="night">Night</option>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="template-end">
              End time
            </label>
            <input
              id="template-end"
              type="time"
              className={FIELD_CLASS}
              value={data.end_time}
              onChange={(event) => setData('end_time', event.target.value)}
            />
            {errors.end_time && <p className="mt-1 text-xs text-red-600">{errors.end_time}</p>}
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="template-supervisor">
              Supervisor
            </label>
            <select
              id="template-supervisor"
              className={FIELD_CLASS}
              value={data.supervisor_id}
              onChange={(event) => setData('supervisor_id', event.target.value ? Number(event.target.value) : '')}
            >
              <option value="">Me (default)</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.name}
                </option>
              ))}
            </select>
            {errors.supervisor_id && <p className="mt-1 text-xs text-red-600">{errors.supervisor_id}</p>}
          </div>

          <div>
            <label className={LABEL_CLASS} htmlFor="template-required">
              Required guards
            </label>
            <input
              id="template-required"
              type="number"
              min={0}
              className={FIELD_CLASS}
              value={data.required_guards ?? ''}
              onChange={(event) =>
                setData('required_guards', event.target.value === '' ? null : Number(event.target.value))
              }
            />
            {errors.required_guards && <p className="mt-1 text-xs text-red-600">{errors.required_guards}</p>}
            {!data.is_global && data.sites.length > 0 && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {suggesting
                  ? 'Checking what the selected sites need...'
                  : suggestedGuards === null
                    ? 'No suggestion for the selected sites.'
                    : `Selected sites currently need ${suggestedGuards}.`}
                {!suggesting && suggestedGuards !== null && data.required_guards === null && (
                  <button
                    type="button"
                    onClick={() => setData('required_guards', suggestedGuards)}
                    className="ml-2 text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                  >
                    Use suggested
                  </button>
                )}
              </p>
            )}
          </div>

          {isEditing && (
            <div>
              <label className={LABEL_CLASS} htmlFor="template-status">
                Status
              </label>
              <select
                id="template-status"
                className={FIELD_CLASS}
                value={data.status ?? 'active'}
                onChange={(event) => setData('status', event.target.value as ShiftFormData['status'])}
              >
                {TEMPLATE_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
              {errors.status && <p className="mt-1 text-xs text-red-600">{errors.status}</p>}
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              <input
                type="checkbox"
                className="rounded border-gray-300 text-coin-600 focus:ring-coin-500 dark:border-gray-600 dark:bg-gray-700"
                checked={Boolean(data.is_global)}
                onChange={(event) => setGeneral(event.target.checked)}
              />
              General shift (applies to every site)
            </label>
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS}>Sites</label>
            <div className="max-h-64 overflow-auto rounded-md border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-950">
              {sites.length === 0 && (
                <p className="px-1 py-2 text-xs text-gray-500 dark:text-gray-400">No sites available.</p>
              )}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sites.map((site) => (
                  <label key={site.id} className="flex items-center gap-2 text-sm text-gray-900 dark:text-gray-100">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-coin-600 focus:ring-coin-500 dark:border-gray-600 dark:bg-gray-700"
                      disabled={Boolean(data.is_global)}
                      checked={data.sites.includes(site.id)}
                      onChange={() => toggleSite(site.id)}
                    />
                    <span className="truncate">{site.name}</span>
                  </label>
                ))}
              </div>
            </div>
            {data.is_global ? (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                A general shift covers every site, so no site needs picking.
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {data.sites.length} site{data.sites.length === 1 ? '' : 's'} selected — at least one is required.
              </p>
            )}
            {errors.sites && <p className="mt-1 text-xs text-red-600">{errors.sites}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL_CLASS} htmlFor="template-description">
              Description
            </label>
            <textarea
              id="template-description"
              rows={3}
              className={FIELD_CLASS}
              value={data.description}
              onChange={(event) => setData('description', event.target.value)}
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
          </div>
        </div>

        <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
          <Button type="button" variant="secondary" onClick={onClose} disabled={processing}>
            Cancel
          </Button>
          <Button type="submit" disabled={processing}>
            {processing ? 'Saving...' : isEditing ? 'Save changes' : 'Create template'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
