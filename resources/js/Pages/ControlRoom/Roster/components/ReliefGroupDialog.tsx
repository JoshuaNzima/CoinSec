import React, { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { plannerRoutes } from '../plannerRoutes';
import { ISO_WEEKDAYS, templateLabel, weekdayName } from '../plannerTypes';
import type { PlannerGroup, PlannerGuard, PlannerReliever, PlannerTemplate } from '../plannerTypes';

interface ReliefGroupDialogProps {
  open: boolean;
  onClose: () => void;
  /** The group being edited, or null to create one. */
  group: PlannerGroup | null;
  /** A suggested batch to start a new group from. */
  prefill: { schedule_shift_id: number; member_ids: number[] } | null;
  guards: PlannerGuard[];
  relievers: PlannerReliever[];
  groups: PlannerGroup[];
  templates: PlannerTemplate[];
  maxPerReliever: number;
}

interface GroupForm {
  name: string;
  reliever_guard_id: number | '';
  schedule_shift_id: number | '';
  member_ids: number[];
}

const selectClass =
  'w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

/**
 * One reliever and the permanent guards whose off days they cover.
 *
 * The rules are checked live (at most N guards, every off day different, one
 * shift) so the operator sees a clash as they tick, not after saving. The server
 * checks the same rules and stays the authority.
 */
export default function ReliefGroupDialog({
  open, onClose, group, prefill, guards, relievers, groups, templates, maxPerReliever,
}: ReliefGroupDialogProps) {
  const { data, setData, post, put, processing, errors, clearErrors } = useForm<GroupForm>({
    name: '', reliever_guard_id: '', schedule_shift_id: '', member_ids: [],
  });

  // The server reports the group-level rules under `members`, which is not a form field, so the typed errors object does not list it.
  const serverErrors = errors as Record<string, string | undefined>;

  useEffect(() => {
    if (!open) return;
    clearErrors();
    if (group) {
      setData({ name: group.name, reliever_guard_id: group.reliever_guard_id, schedule_shift_id: group.schedule_shift_id, member_ids: group.member_ids });
    } else {
      setData({
        name: `Relief group ${groups.length + 1}`,
        reliever_guard_id: '',
        schedule_shift_id: prefill?.schedule_shift_id ?? '',
        member_ids: prefill?.member_ids ?? [],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, group?.id, prefill]);

  const takenRelievers = new Set(groups.filter((g) => g.id !== group?.id).map((g) => g.reliever_guard_id));
  const availableRelievers = relievers.filter((r) => !takenRelievers.has(r.id));

  const eligible = useMemo(
    () => guards.filter((guard) =>
      guard.schedule !== null
      && guard.schedule.off_weekday !== null
      && guard.schedule.schedule_shift_id === data.schedule_shift_id
      && (guard.relief_group_id === null || guard.relief_group_id === group?.id)),
    [guards, data.schedule_shift_id, group?.id],
  );

  const selected = eligible.filter((guard) => data.member_ids.includes(guard.id));
  const byWeekday = new Map<number, PlannerGuard[]>();
  selected.forEach((guard) => {
    const day = guard.schedule!.off_weekday as number;
    byWeekday.set(day, [...(byWeekday.get(day) ?? []), guard]);
  });
  const clashes = [...byWeekday.entries()].filter(([, people]) => people.length > 1);
  const tooMany = selected.length > maxPerReliever;
  const valid = data.name.trim() !== '' && data.reliever_guard_id !== '' && data.schedule_shift_id !== ''
    && selected.length > 0 && !tooMany && clashes.length === 0;

  const toggle = (guardId: number) =>
    setData('member_ids', data.member_ids.includes(guardId)
      ? data.member_ids.filter((id) => id !== guardId)
      : [...data.member_ids, guardId]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const options = { preserveScroll: true, onSuccess: onClose };
    if (group) put(plannerRoutes.updateGroup(group.id), options);
    else post(plannerRoutes.storeGroup(), options);
  };

  return (
    <Modal show={open} onClose={() => !processing && onClose()} maxWidth="2xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Users" size={20} className="text-coin-600 dark:text-coin-400" />
          {group ? 'Edit relief group' : 'New relief group'}
        </h2>
        <button type="button" onClick={() => !processing && onClose()} className="text-gray-400 hover:text-gray-600 dark:text-gray-300">
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <form className="space-y-4 bg-white px-6 py-4 dark:bg-gray-900" onSubmit={submit}>
        {serverErrors.members && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300">
            {serverErrors.members}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="group-name">Name</label>
            <input id="group-name" className={selectClass} value={data.name} disabled={processing} onChange={(e) => setData('name', e.target.value)} />
            {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="group-shift">Shift</label>
            <select id="group-shift" className={selectClass} value={data.schedule_shift_id} disabled={processing || group !== null}
              onChange={(e) => setData({ ...data, schedule_shift_id: e.target.value ? Number(e.target.value) : '', member_ids: [] })}>
              <option value="">Choose a shift</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{templateLabel(t)}</option>)}
            </select>
            {errors.schedule_shift_id && <p className="text-sm text-red-600">{errors.schedule_shift_id}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="group-reliever">Reliever</label>
            <select id="group-reliever" className={selectClass} value={data.reliever_guard_id} disabled={processing}
              onChange={(e) => setData('reliever_guard_id', e.target.value ? Number(e.target.value) : '')}>
              <option value="">Choose a reliever</option>
              {availableRelievers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            {errors.reliever_guard_id && <p className="text-sm text-red-600">{errors.reliever_guard_id}</p>}
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Guards covered</span>
            <span className={`text-xs ${tooMany ? 'font-semibold text-red-600' : 'text-gray-500 dark:text-gray-400'}`}>
              {selected.length} of {maxPerReliever}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1" aria-label="Which day each guard is off">
            {ISO_WEEKDAYS.map((day, index) => {
              const people = byWeekday.get(index + 1) ?? [];
              const clash = people.length > 1;
              return (
                <div key={day} className={`rounded-md border p-1.5 text-center text-xs ${clash
                  ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300'
                  : people.length === 1
                    ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300'
                    : 'border-dashed border-gray-300 text-gray-400 dark:border-gray-700'}`}>
                  <div className="font-medium">{day.substring(0, 3)}</div>
                  <div className="truncate">{people.length === 0 ? 'free' : people.map((p) => p.name.split(' ')[0]).join(', ')}</div>
                </div>
              );
            })}
          </div>
          {clashes.length > 0 && (
            <p className="mt-2 text-sm text-red-600">
              {clashes.map(([day, people]) => `${people.map((p) => p.name).join(' and ')} are both off on ${weekdayName(day)}`).join('. ')}.
              A reliever can only cover one guard a day, so put them in different groups.
            </p>
          )}
          {tooMany && <p className="mt-2 text-sm text-red-600">A reliever can cover at most {maxPerReliever} guards.</p>}

          <div className="mt-3 max-h-56 divide-y overflow-y-auto rounded-md border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
            {data.schedule_shift_id === '' && <p className="p-3 text-sm text-gray-500">Choose a shift to see the guards on it.</p>}
            {data.schedule_shift_id !== '' && eligible.length === 0 && (
              <p className="p-3 text-sm text-gray-500">No guards on this shift are free to add. A guard needs a post with a weekly off day, and can only be in one group.</p>
            )}
            {eligible.map((guard) => (
              <label key={guard.id} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <input type="checkbox" checked={data.member_ids.includes(guard.id)} disabled={processing} onChange={() => toggle(guard.id)} />
                <span className="flex-1 text-gray-900 dark:text-gray-100">{guard.name}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{guard.schedule?.site_name} · off {weekdayName(guard.schedule?.off_weekday)}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={processing}
            className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100">Cancel</button>
          <button type="submit" disabled={processing || !valid}
            className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50">
            {processing ? 'Saving...' : group ? 'Save group' : 'Create group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
