import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { plannerRoutes } from '../plannerRoutes';
import { ISO_WEEKDAYS, templateLabel } from '../plannerTypes';
import type { PlannerGuard, PlannerSite, PlannerTemplate } from '../plannerTypes';

interface GuardScheduleDialogProps {
  open: boolean;
  onClose: () => void;
  guard: PlannerGuard | null;
  sites: PlannerSite[];
  templates: PlannerTemplate[];
}

interface ScheduleForm {
  guard_id: number | '';
  client_site_id: number | '';
  schedule_shift_id: number | '';
  off_weekday: number | '';
}

function seed(guard: PlannerGuard | null): ScheduleForm {
  return {
    guard_id: guard?.id ?? '',
    client_site_id: guard?.schedule?.client_site_id ?? '',
    schedule_shift_id: guard?.schedule?.schedule_shift_id ?? '',
    off_weekday: guard?.schedule?.off_weekday ?? '',
  };
}

const selectClass =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

/**
 * Put one guard on a post: a site, a shift and a weekly off day. That is all an
 * operator enters; the roster is generated from it.
 */
export default function GuardScheduleDialog({ open, onClose, guard, sites, templates }: GuardScheduleDialogProps) {
  const { data, setData, post, processing, errors, clearErrors } = useForm<ScheduleForm>(seed(guard));

  // The server also reports errors under keys that are not form fields (`relief`), which the typed errors object does not list.
  const serverErrors = errors as Record<string, string | undefined>;

  useEffect(() => {
    if (!open) return;
    clearErrors();
    const seeded = seed(guard);
    (Object.keys(seeded) as (keyof ScheduleForm)[]).forEach((key) => setData(key, seeded[key] as never));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, guard?.id]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    post(plannerRoutes.storeSchedule(), { preserveScroll: true, onSuccess: onClose });
  };

  const ready = data.guard_id !== '' && data.client_site_id !== '' && data.schedule_shift_id !== '' && data.off_weekday !== '';

  return (
    <Modal show={open} onClose={() => !processing && onClose()} maxWidth="lg">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="CalendarCog" size={20} className="text-coin-600 dark:text-coin-400" />
          {guard?.schedule ? 'Change post' : 'Put on a post'}: {guard?.name}
        </h2>
        <button type="button" onClick={() => !processing && onClose()} className="text-gray-400 hover:text-gray-600 dark:text-gray-300">
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <form className="space-y-4 bg-white px-6 py-4 dark:bg-gray-900" onSubmit={submit}>
        {serverErrors.relief && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
            {serverErrors.relief}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="schedule-site">Site</label>
          <select id="schedule-site" required className={selectClass} value={data.client_site_id} disabled={processing}
            onChange={(e) => setData('client_site_id', e.target.value ? Number(e.target.value) : '')}>
            <option value="">Choose a site</option>
            {sites.map((site) => <option key={site.id} value={site.id}>{site.name}</option>)}
          </select>
          {errors.client_site_id && <p className="text-sm text-red-600">{errors.client_site_id}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="schedule-shift">Shift</label>
          <select id="schedule-shift" required className={selectClass} value={data.schedule_shift_id} disabled={processing}
            onChange={(e) => setData('schedule_shift_id', e.target.value ? Number(e.target.value) : '')}>
            <option value="">Choose a shift</option>
            {templates.map((template) => <option key={template.id} value={template.id}>{templateLabel(template)}</option>)}
          </select>
          {errors.schedule_shift_id && <p className="text-sm text-red-600">{errors.schedule_shift_id}</p>}
        </div>

        <fieldset>
          <legend className="block text-sm font-medium text-gray-900 dark:text-gray-100">Weekly day off</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {ISO_WEEKDAYS.map((day, index) => {
              const value = index + 1;
              const selected = data.off_weekday === value;
              return (
                <button key={day} type="button" disabled={processing} onClick={() => setData('off_weekday', value)}
                  aria-pressed={selected}
                  className={`rounded-md border px-3 py-1.5 text-sm ${selected
                    ? 'border-coin-700 bg-coin-700 text-white'
                    : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200'}`}>
                  {day.substring(0, 3)}
                </button>
              );
            })}
          </div>
          {errors.off_weekday && <p className="text-sm text-red-600">{errors.off_weekday}</p>}
        </fieldset>

        <p className="text-xs text-gray-500 dark:text-gray-400">
          Saving updates the roster from today. Past days and shifts already started are never changed.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={processing}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100">Cancel</button>
          <button type="submit" disabled={processing || !ready}
            className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50">
            {processing ? 'Saving...' : 'Save post'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
