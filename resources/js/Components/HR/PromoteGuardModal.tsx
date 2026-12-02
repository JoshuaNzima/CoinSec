import React, { useEffect } from 'react';
import Modal from '@/Components/Modal';
import { useForm } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

export default function PromoteGuardModal({
  open,
  guard,
  zones = [],
  positions = {},
  routeName,
  onClose,
  onSuccess,
}: {
  open: boolean;
  guard: { id: number; name: string; email?: string | null; position_paygroup?: string | null } | null;
  zones: Array<{ id: number; name: string }>;
  positions: Record<
    string,
    {
      label: string;
      hierarchy: string | null;
      level: number | null;
      access_role: string | null;
    }
  >;
  routeName: 'hr.guards.promote' | 'admin.guards.promote';
  onClose: () => void;
  onSuccess: () => void;
}) {
  const firstPosition = Object.keys(positions)[0] ?? '';
  const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
    position_paygroup: string;
    zone_id?: number | '';
    email: string;
  }>({ position_paygroup: firstPosition, zone_id: '', email: '' });

  useEffect(() => {
    if (open) {
      reset('position_paygroup', 'zone_id', 'email');
      setData('position_paygroup', guard?.position_paygroup && positions[guard.position_paygroup]
        ? guard.position_paygroup
        : firstPosition);
      setData('email', guard?.email ?? '');
      clearErrors();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, guard?.id, firstPosition]);

  const selectedPosition = positions[data.position_paygroup];
  const requiresZone = selectedPosition?.access_role === 'zone_commander';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guard) return;
    post(safeRoute(routeName, guard.id), {
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      preserveScroll: true,
    });
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="md">
      <form onSubmit={submit} className="p-4 sm:p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100">Assign Guard Position</h3>
          <p className="text-sm text-gray-600 dark:text-slate-400">{guard?.name}</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700 dark:text-slate-300">New Position</label>
            <select
              className="w-full rounded-md border border-gray-300 dark:border-slate-700 px-3 py-2 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={data.position_paygroup}
              onChange={(e) => setData('position_paygroup', e.target.value)}
              required
            >
              <option value="">Select a configured position</option>
              {Object.entries(positions).map(([key, position]) => (
                <option key={key} value={key}>
                  {position.label}
                  {position.hierarchy && position.level
                    ? ` — ${position.hierarchy}, Level ${position.level}`
                    : ''}
                </option>
              ))}
            </select>
            {errors.position_paygroup && <div className="text-sm text-red-600">{errors.position_paygroup}</div>}
            {selectedPosition?.access_role && (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                App access role: {selectedPosition.access_role.replaceAll('_', ' ')}. A login account will be
                created or updated for this assignment.
              </p>
            )}
            {selectedPosition && !selectedPosition.access_role && (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                This position does not grant app access or create a login account.
              </p>
            )}
            {Object.keys(positions).length === 0 && (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                HR has not configured any positions yet. Configure positions in HR Compensation.
              </p>
            )}
          </div>

          {selectedPosition?.access_role && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700 dark:text-slate-300" htmlFor="promotion-email">
                Account email
              </label>
              <input
                id="promotion-email"
                type="email"
                maxLength={255}
                value={data.email}
                onChange={(event) => setData('email', event.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              {errors.email && <div className="text-sm text-red-600">{errors.email}</div>}
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {data.email
                  ? 'This email will be used for the app account.'
                  : 'No email is on file. You can enter one, or leave this blank to generate an account email when you confirm.'}
              </p>
            </div>
          )}

          {requiresZone && (
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700 dark:text-slate-300">Assign Zone</label>
              <select
                className="w-full rounded-md border border-gray-300 dark:border-slate-700 px-3 py-2 bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={data.zone_id || ''}
                onChange={(e) => setData('zone_id', e.target.value ? Number(e.target.value) : '')}
                required
              >
                <option value="">Select zone</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </select>
              {errors.zone_id && <div className="text-sm text-red-600">{errors.zone_id}</div>}
            </div>
          )}

        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center px-4 py-2 rounded-md border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={processing || !selectedPosition}
            className="inline-flex items-center px-4 py-2 rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
          >
            {processing ? 'Saving...' : 'Assign position'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
