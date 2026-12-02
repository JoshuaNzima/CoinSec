import React, { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { plannerRoutes } from '../plannerRoutes';
import { isNightTemplate, templateLabel } from '../plannerTypes';
import type { PlannerSite, PlannerTemplate } from '../plannerTypes';

interface SiteRequirementsDialogProps {
  open: boolean;
  onClose: () => void;
  site: PlannerSite | null;
  templates: PlannerTemplate[];
  maxPerReliever: number;
}

interface SpecialRow {
  schedule_shift_id: number | '';
  guards_required: number;
  starts_on: string;
  ends_on: string;
}

const inputClass =
  'rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

/**
 * What a site needs, per shift. Day and night are always there; any other shift,
 * and any request that only lasts a few days, is added on top.
 */
export default function SiteRequirementsDialog({ open, onClose, site, templates, maxPerReliever }: SiteRequirementsDialogProps) {
  const [standing, setStanding] = useState<Record<number, number>>({});
  const [shown, setShown] = useState<number[]>([]);
  const [special, setSpecial] = useState<SpecialRow[]>([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dayTemplate = templates.find((t) => !isNightTemplate(t));
  const nightTemplate = templates.find((t) => isNightTemplate(t));

  useEffect(() => {
    if (!open || !site) return;
    const counts: Record<number, number> = {};
    site.requirements
      .filter((r) => r.starts_on === null && r.ends_on === null)
      .forEach((r) => { counts[r.schedule_shift_id] = (counts[r.schedule_shift_id] ?? 0) + r.guards_required; });
    const ids = [dayTemplate?.id, nightTemplate?.id, ...Object.keys(counts).map(Number)]
      .filter((id): id is number => typeof id === 'number');
    setStanding(counts);
    setShown(Array.from(new Set(ids)));
    setSpecial(site.requirements
      .filter((r) => r.starts_on !== null || r.ends_on !== null)
      .map((r) => ({ schedule_shift_id: r.schedule_shift_id, guards_required: r.guards_required, starts_on: r.starts_on ?? '', ends_on: r.ends_on ?? '' })));
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, site?.id]);

  if (!site) return null;

  const templateById = (id: number) => templates.find((t) => t.id === id);
  const otherTemplates = templates.filter((t) => !shown.includes(t.id));
  const specialValid = special.every((row) => row.schedule_shift_id !== '' && row.starts_on !== '' && row.ends_on !== '' && row.ends_on >= row.starts_on);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setProcessing(true);
    setError(null);
    const rows = [
      ...shown.map((id) => ({ schedule_shift_id: id, guards_required: standing[id] ?? 0, starts_on: null, ends_on: null })),
      ...special.map((row) => ({ schedule_shift_id: row.schedule_shift_id as number, guards_required: row.guards_required, starts_on: row.starts_on, ends_on: row.ends_on })),
    ];
    router.put(plannerRoutes.saveRequirements(site.id), { rows }, {
      preserveScroll: true,
      onSuccess: onClose,
      onError: (errors) => setError(Object.values(errors)[0] ?? 'Could not save the requirements.'),
      onFinish: () => setProcessing(false),
    });
  };

  return (
    <Modal show={open} onClose={() => !processing && onClose()} maxWidth="2xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Building2" size={20} className="text-coin-600 dark:text-coin-400" />
          Guards needed: {site.name}
        </h2>
        <button type="button" onClick={() => !processing && onClose()} className="text-gray-400 hover:text-gray-600 dark:text-gray-300">
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <form className="space-y-5 bg-white px-6 py-4 dark:bg-gray-900" onSubmit={submit}>
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">{error}</div>}

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Every week</h3>
          {shown.map((id) => {
            const template = templateById(id);
            if (!template) return null;
            const count = standing[id] ?? 0;
            return (
              <div key={id} className="flex items-center gap-3">
                <label className="flex-1 text-sm text-gray-900 dark:text-gray-100" htmlFor={`need-${id}`}>{templateLabel(template)}</label>
                <input id={`need-${id}`} type="number" min={0} max={500} className={`${inputClass} w-24`} value={count} disabled={processing}
                  onChange={(e) => setStanding({ ...standing, [id]: Math.max(0, Number(e.target.value) || 0) })} />
                <span className="w-44 text-xs text-gray-500 dark:text-gray-400">
                  {site.staffed[String(id)] ?? 0} on post · needs {count} reliever-day{count === 1 ? '' : 's'}/week
                </span>
              </div>
            );
          })}
          {otherTemplates.length > 0 && (
            <select className={`${inputClass} text-sm`} value="" disabled={processing}
              onChange={(e) => e.target.value && setShown([...shown, Number(e.target.value)])}>
              <option value="">+ Add another shift...</option>
              {otherTemplates.map((t) => <option key={t.id} value={t.id}>{templateLabel(t)}</option>)}
            </select>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Each guard's weekly off day is one reliever-day. One reliever supplies {maxPerReliever} a week.
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Special requests (a few days only)</h3>
            <button type="button" disabled={processing} className="text-sm text-coin-700 hover:underline dark:text-coin-400"
              onClick={() => setSpecial([...special, { schedule_shift_id: dayTemplate?.id ?? '', guards_required: 1, starts_on: '', ends_on: '' }])}>
              + Add
            </button>
          </div>
          {special.length === 0 && <p className="text-xs text-gray-500 dark:text-gray-400">None. These add to the weekly number between two dates, then stop on their own.</p>}
          {special.map((row, index) => (
            <div key={index} className="flex flex-wrap items-center gap-2">
              <select className={`${inputClass} flex-1 text-sm`} value={row.schedule_shift_id} disabled={processing}
                onChange={(e) => setSpecial(special.map((r, i) => i === index ? { ...r, schedule_shift_id: e.target.value ? Number(e.target.value) : '' } : r))}>
                <option value="">Shift</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{templateLabel(t)}</option>)}
              </select>
              <input type="number" min={1} max={500} aria-label="Extra guards" className={`${inputClass} w-20 text-sm`} value={row.guards_required} disabled={processing}
                onChange={(e) => setSpecial(special.map((r, i) => i === index ? { ...r, guards_required: Math.max(1, Number(e.target.value) || 1) } : r))} />
              <input type="date" aria-label="From" className={`${inputClass} text-sm`} value={row.starts_on} disabled={processing}
                onChange={(e) => setSpecial(special.map((r, i) => i === index ? { ...r, starts_on: e.target.value } : r))} />
              <input type="date" aria-label="To" className={`${inputClass} text-sm`} value={row.ends_on} disabled={processing}
                onChange={(e) => setSpecial(special.map((r, i) => i === index ? { ...r, ends_on: e.target.value } : r))} />
              <button type="button" aria-label="Remove request" disabled={processing} className="text-gray-400 hover:text-red-600"
                onClick={() => setSpecial(special.filter((_, i) => i !== index))}>
                <IconMapper name="Trash2" size={16} />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={processing}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100">Cancel</button>
          <button type="submit" disabled={processing || !specialValid}
            className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50">
            {processing ? 'Saving...' : 'Save requirements'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
