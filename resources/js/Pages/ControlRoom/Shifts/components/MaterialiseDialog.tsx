import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { patternRoutes } from '../patternRoutes';
import { formatPatternDate } from '../patternDisplay';
import type { MaterialiseFormData, PatternMaterialiseReport, PatternZoneOption } from '../patternTypes';

interface MaterialiseDialogProps {
  open: boolean;
  onClose: () => void;
  zones: PatternZoneOption[];
  /** The window the dialog opens on, `Y-m-d`. */
  defaultFrom: string;
  defaultTo: string;
}

/** The csrf token the XHR needs, read the way the app exposes it. */
function csrfToken(): string {
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta ? (meta.getAttribute('content') ?? '') : '';
}

/**
 * Build the roster for a horizon from the standing patterns.
 *
 * The weekly chore this feature removes was one of judgement: an operator could
 * not tell what a run would do until it had done it. So the dialog previews
 * first - the same run with `dry_run` set, which counts every shift it would
 * create and every guard-day it would skip, and why - and only then builds.
 * Both calls hit the same endpoint and read the same `ShiftGenerationReport`,
 * so the preview cannot promise something the build does not do.
 */
export default function MaterialiseDialog({ open, onClose, zones, defaultFrom, defaultTo }: MaterialiseDialogProps) {
  const [form, setForm] = useState<MaterialiseFormData>({
    from: defaultFrom,
    to: defaultTo,
    zone_id: '',
    dry_run: true,
  });
  const [report, setReport] = useState<PatternMaterialiseReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ranDryRun, setRanDryRun] = useState(false);

  const set = <K extends keyof MaterialiseFormData>(key: K, value: MaterialiseFormData[K]) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  const run = async (dryRun: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(patternRoutes.materialise(), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-CSRF-TOKEN': csrfToken(),
        },
        body: JSON.stringify({
          from: form.from,
          to: form.to,
          zone_id: form.zone_id === '' ? null : form.zone_id,
          dry_run: dryRun,
        }),
      });

      if (!response.ok) {
        throw new Error('The roster could not be built. Check the dates and try again.');
      }

      const payload = (await response.json()) as { report: PatternMaterialiseReport };
      setReport(payload.report);
      setRanDryRun(dryRun);

      if (!dryRun) {
        // The build wrote shifts, so refresh the page's own lists behind us.
        router.reload();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The roster could not be built.');
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    if (busy) return;
    setReport(null);
    setRanDryRun(false);
    setError(null);
    onClose();
  };

  const disabled = busy || !form.from || !form.to;

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="CalendarCog" size={20} className="text-coin-600 dark:text-coin-400" />
          Build Roster From Patterns
        </h2>
        <button
          type="button"
          onClick={handleClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
        >
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <div className="space-y-4 bg-white px-6 py-4 dark:bg-gray-900">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          The scheduler walks the window, writes a shift for every day a guard works and is not off, and leaves any
          shift already on the roster alone. Preview it first to see what it would do.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">From</label>
            <input
              type="date"
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={form.from}
              onChange={(event) => set('from', event.target.value)}
              disabled={busy}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">To</label>
            <input
              type="date"
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={form.to}
              onChange={(event) => set('to', event.target.value)}
              disabled={busy}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Zone</label>
            <select
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={form.zone_id}
              onChange={(event) => set('zone_id', event.target.value ? Number(event.target.value) : '')}
              disabled={busy}
            >
              <option value="">All zones</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
            <IconMapper name="TriangleAlert" size={15} />
            {error}
          </div>
        )}

        {report && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950/60">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  ranDryRun
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                    : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                }`}
              >
                {ranDryRun ? 'Preview only' : 'Built'}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {formatPatternDate(report.from)} to {formatPatternDate(report.to)} - {report.guards_considered} guards
                considered
              </span>
            </div>
            <p className="text-sm text-gray-700 dark:text-gray-200">{report.summary}</p>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <ReportStat label={ranDryRun ? 'Would create' : 'Created'} value={report.created} tone="green" />
              <ReportStat label="Already rostered" value={report.skipped_existing} />
              <ReportStat label="Off-days" value={report.skipped_off_day} />
              <ReportStat label="No site" value={report.skipped_no_site} />
              <ReportStat label="Overlaps" value={report.skipped_overlap} />
              <ReportStat label="Locked" value={report.skipped_locked} />
            </div>

            {report.patternless_guards.length > 0 && (
              <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
                No pattern, so never rostered: {report.patternless_guards.map((guard) => guard.name).join(', ')}
              </p>
            )}
            {report.timeless_pattern_guards.length > 0 && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                Pattern without a shift template: {report.timeless_pattern_guards.map((guard) => guard.name).join(', ')}
              </p>
            )}
            {report.unassigned_guards.length > 0 && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                Pattern but no site to work: {report.unassigned_guards.map((guard) => guard.name).join(', ')}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col justify-end gap-2 pt-2 sm:flex-row">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            disabled={busy}
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => run(true)}
            disabled={disabled}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-coin-200 px-4 py-2 text-sm text-coin-800 hover:bg-coin-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-gray-800"
          >
            <IconMapper name="Eye" size={15} />
            {busy && form.dry_run ? 'Working...' : 'Preview (dry run)'}
          </button>
          <button
            type="button"
            onClick={() => run(false)}
            disabled={disabled}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50"
          >
            <IconMapper name="Hammer" size={15} />
            Build Roster
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** One counted outcome from the run. */
function ReportStat({ label, value, tone = 'gray' }: { label: string; value: number; tone?: 'gray' | 'green' }) {
  const valueClass = tone === 'green' ? 'text-green-700 dark:text-green-300' : 'text-gray-900 dark:text-gray-100';
  return (
    <div className="rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
      <div className="text-[11px] text-gray-500 dark:text-gray-400">{label}</div>
      <div className={`text-lg font-semibold ${valueClass}`}>{value}</div>
    </div>
  );
}
