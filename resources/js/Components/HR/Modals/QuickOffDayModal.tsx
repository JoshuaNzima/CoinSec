import type { FormEvent } from 'react';
import type { InertiaFormProps } from '@inertiajs/react';
import { ModalForm } from './ModalForm';
import { safeRoute } from '@/utils/route';

export interface OffDayFormData {
  guard_id: string;
  start_date: string;
  end_date: string;
  reason: string;
}

export interface HrGuardOption {
  id: number;
  name: string;
  employee_id?: string | null;
}

interface QuickOffDayModalProps {
  open: boolean;
  onClose: () => void;
  form: InertiaFormProps<OffDayFormData>;
  guards: HrGuardOption[];
}

export function QuickOffDayModal({ open, onClose, form, guards }: QuickOffDayModalProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.post(safeRoute('hr.leaves.off-days.store'), { onSuccess: onClose });
  };

  return (
    <ModalForm open={open} onClose={onClose} title="Add Off Day">
      <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
        <div>
          <label className="block text-sm font-medium">Guard</label>
          <select
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.guard_id}
            onChange={(event) => form.setData('guard_id', event.target.value)}
          >
            <option value="">Select guard…</option>
            {guards.map((guard) => (
              <option key={guard.id} value={guard.id}>
                {guard.name}
                {guard.employee_id ? ` (${guard.employee_id})` : ''}
              </option>
            ))}
          </select>
          {form.errors.guard_id && <p className="text-xs text-red-600 mt-1">{form.errors.guard_id}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Start Date</label>
            <input
              type="date"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.start_date}
              onChange={(event) => form.setData('start_date', event.target.value)}
            />
            {form.errors.start_date && <p className="text-xs text-red-600 mt-1">{form.errors.start_date}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">End Date</label>
            <input
              type="date"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.end_date}
              onChange={(event) => form.setData('end_date', event.target.value)}
            />
            {form.errors.end_date && <p className="text-xs text-red-600 mt-1">{form.errors.end_date}</p>}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Reason</label>
          <input
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.reason}
            onChange={(event) => form.setData('reason', event.target.value)}
          />
          {form.errors.reason && <p className="text-xs text-red-600 mt-1">{form.errors.reason}</p>}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            disabled={form.processing}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={form.processing}
            className="px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {form.processing ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </ModalForm>
  );
}
