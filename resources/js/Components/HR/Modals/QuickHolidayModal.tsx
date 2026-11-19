import type { FormEvent } from 'react';
import type { InertiaFormProps } from '@inertiajs/react';
import { ModalForm } from './ModalForm';
import { safeRoute } from '@/utils/route';

export interface HolidayFormData {
  name: string;
  date: string;
  is_recurring: boolean;
  type: 'company' | 'public';
}

interface QuickHolidayModalProps {
  open: boolean;
  onClose: () => void;
  form: InertiaFormProps<HolidayFormData>;
}

export function QuickHolidayModal({ open, onClose, form }: QuickHolidayModalProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.post(safeRoute('hr.leaves.holidays.store'), { onSuccess: onClose });
  };

  return (
    <ModalForm open={open} onClose={onClose} title="Add Holiday">
      <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
        <div>
          <label className="block text-sm font-medium">Name</label>
          <input
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.name}
            onChange={(event) => form.setData('name', event.target.value)}
          />
          {form.errors.name && <p className="text-xs text-red-600 mt-1">{form.errors.name}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium">Date</label>
          <input
            type="date"
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.date}
            onChange={(event) => form.setData('date', event.target.value)}
          />
          {form.errors.date && <p className="text-xs text-red-600 mt-1">{form.errors.date}</p>}
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.data.is_recurring}
              onChange={(event) => form.setData('is_recurring', event.target.checked)}
            />
            <span>Recurring annually</span>
          </label>
          <label className="text-sm">
            <span className="mr-2">Type</span>
            <select
              className="border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.type}
              onChange={(event) => form.setData('type', event.target.value as HolidayFormData['type'])}
            >
              <option value="company">Company</option>
              <option value="public">Public</option>
            </select>
          </label>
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
            className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
          >
            {form.processing ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </ModalForm>
  );
}
