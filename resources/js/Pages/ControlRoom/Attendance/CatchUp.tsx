import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import PageHeader from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';

interface CatchUpEntry {
  guard_id: number;
  guard_name: string | null;
  employee_id: string | null;
  site_id: number | null;
  site_name: string | null;
  date: string;
  /** Whether this user may record the day now (Tuesday window, or super admin). */
  editable: boolean;
}

interface CatchUpWindow {
  open: boolean;
  is_super_admin: boolean;
  is_tuesday: boolean;
  previous_week: { start: string; end: string };
}

interface CatchUpData {
  entries?: CatchUpEntry[];
  mode?: 'manual' | 'auto_present' | 'auto_absent';
  window?: CatchUpWindow;
  lookbackDays?: number;
}

type CatchUpPageProps = PageProps & CatchUpData & { errors?: Record<string, string> };
type Outcome = 'present' | 'absent';

const MODE_NOTE: Record<NonNullable<CatchUpData['mode']>, string> = {
  manual: 'Attendance is taken by hand. These guards were rostered to work but nobody recorded anything, so each day counts against attendance until it is recorded.',
  auto_present: 'Auto-present is on, so the system marks guards present when a shift starts. These days were missed by it and still need a person.',
  auto_absent: 'Auto-absent is on, so the system marks unattended shifts absent after the day. These days were not covered by that run and still need a person.',
};

const cellClass = 'px-3 py-2 text-sm text-gray-900 dark:text-gray-100';
const headClass = 'px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400';

const keyOf = (entry: CatchUpEntry): string => `${entry.guard_id}|${entry.date}`;

function prettyDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

/**
 * Rostered days with no attendance update, and a way to record them.
 *
 * Recording follows the same rule as every other Control Room attendance edit: Tuesdays,
 * for the previous Monday to Sunday. Outside that, the list still shows what is missing.
 */
export default function CatchUp() {
  const {
    entries = [], mode = 'manual', window: editWindow, lookbackDays = 21, flash, errors = {},
  } = usePage<CatchUpPageProps>().props;

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [outcome, setOutcome] = useState<Outcome>('present');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const editable = useMemo(() => entries.filter((entry) => entry.editable), [entries]);
  const allSelected = editable.length > 0 && editable.every((entry) => selected.has(keyOf(entry)));
  const flashSuccess = flash?.success;
  const errorMessage = errors.entries ?? errors.reason ?? errors.status ?? null;

  const toggle = (entry: CatchUpEntry) => {
    const next = new Set(selected);
    if (next.has(keyOf(entry))) next.delete(keyOf(entry));
    else next.add(keyOf(entry));
    setSelected(next);
  };

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(editable.map(keyOf)));

  const submit = () => {
    setBusy(true);
    router.post(
      safeRoute('control-room.attendance.catch-up.store'),
      {
        entries: entries.filter((entry) => selected.has(keyOf(entry))).map((entry) => ({ guard_id: entry.guard_id, date: entry.date })),
        status: outcome,
        reason,
      },
      {
        preserveScroll: true,
        onSuccess: () => { setSelected(new Set()); setReason(''); },
        onFinish: () => setBusy(false),
      },
    );
  };

  return (
    <AuthenticatedLayout header="Attendance Catch-up">
      <Head title="Attendance Catch-up" />

      <PageContainer>
        <PageHeader
          title="Attendance Catch-up"
          description={`Rostered days in the last ${lookbackDays} days with no attendance update.`}
        />

        {flashSuccess && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
            <IconMapper name="CircleCheck" size={16} />
            {flashSuccess}
          </div>
        )}
        {errorMessage && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <p className="text-sm text-gray-600 dark:text-gray-400">{MODE_NOTE[mode]}</p>

        {editWindow && (
          <div className={`rounded-lg border px-4 py-3 text-sm ${editWindow.open
            ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300'
            : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200'}`}>
            {editWindow.is_super_admin
              ? 'As a super admin you can record any of these days.'
              : editWindow.is_tuesday
                ? `The edit window is open. You can record days from last week (${prettyDate(editWindow.previous_week.start)} to ${prettyDate(editWindow.previous_week.end)}).`
                : 'Attendance can only be recorded on Tuesdays, for the previous Monday to Sunday. Until then these days stay listed and keep counting against the attendance rate.'}
          </div>
        )}

        {entries.length === 0 ? (
          <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
            Every rostered day has an attendance update.
          </p>
        ) : (
          <>
            {editable.length > 0 && (
              <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Record selected days as</span>
                  {(['present', 'absent'] as const).map((value) => (
                    <label key={value} className="flex items-center gap-1.5 text-sm text-gray-900 dark:text-gray-100">
                      <input type="radio" name="outcome" checked={outcome === value} disabled={busy} onChange={() => setOutcome(value)} />
                      {value === 'present' ? 'Present' : 'Absent'}
                    </label>
                  ))}
                </div>
                <div>
                  <label htmlFor="catch-up-reason" className="block text-sm font-medium text-gray-900 dark:text-gray-100">Reason (kept on each record)</label>
                  <textarea id="catch-up-reason" rows={2} maxLength={500} value={reason} disabled={busy}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="For example: confirmed with the site supervisor"
                    className="mt-1 w-full rounded-md border border-gray-200 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100" />
                </div>
                <Button type="button" onClick={submit} disabled={busy || selected.size === 0 || reason.trim() === ''}>
                  {busy ? 'Recording...' : `Record ${selected.size} day${selected.size === 1 ? '' : 's'}`}
                </Button>
              </div>
            )}

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
                <thead><tr>
                  <th className={headClass}>
                    {editable.length > 0 && <input type="checkbox" aria-label="Select all days you can record" checked={allSelected} onChange={toggleAll} />}
                  </th>
                  <th className={headClass}>Date</th><th className={headClass}>Guard</th><th className={headClass}>Site</th>
                  <th className={headClass}>Status</th><th className={headClass} />
                </tr></thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {entries.map((entry) => (
                    <tr key={keyOf(entry)} className={entry.editable ? '' : 'opacity-60'}>
                      <td className={cellClass}>
                        {entry.editable && (
                          <input type="checkbox" aria-label={`Select ${entry.guard_name ?? 'guard'} on ${entry.date}`}
                            checked={selected.has(keyOf(entry))} disabled={busy} onChange={() => toggle(entry)} />
                        )}
                      </td>
                      <td className={cellClass}>{prettyDate(entry.date)}</td>
                      <td className={cellClass}>
                        {entry.guard_name ?? `Guard ${entry.guard_id}`}
                        {entry.employee_id && <span className="ml-2 text-xs text-gray-500">{entry.employee_id}</span>}
                      </td>
                      <td className={cellClass}>{entry.site_name ?? '-'}</td>
                      <td className={cellClass}>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                          No attendance update
                        </span>
                      </td>
                      <td className={`${cellClass} text-xs text-gray-500`}>
                        {entry.editable ? '' : editWindow?.is_tuesday ? 'Older than last week: super admin only' : 'Opens on Tuesday'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
