import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { safeRoute } from '@/utils/route';
import type { EventItem, Holiday } from '@/Pages/HR/Roster/types';
import { showConfirm } from '@/Components/ui/dialog-service';


export function AddHolidayModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { data, setData, post, processing, errors, reset } = useForm<Holiday>({
    name: '',
    date: '',
    is_recurring: false,
    type: 'company',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('hr.leaves.holidays.store'), {
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add Holiday</h2>
        <button
          type="button"
          onClick={handleClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium">Name</label>
            <input
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.name}
              onChange={(e) => setData('name', e.target.value)}
            />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Date</label>
            <input
              type="date"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.date}
              onChange={(e) => setData('date', e.target.value)}
            />
            {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!data.is_recurring}
                onChange={(e) => setData('is_recurring', e.target.checked)}
              />
              <span>Recurring annually</span>
            </label>
            <label className="text-sm">
              <span className="mr-2">Type</span>
              <select
                className="border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={data.type}
                onChange={(e) => setData('type', e.target.value as 'company' | 'public')}
              >
                <option value="company">Company</option>
                <option value="public">Public</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
            >
              {processing ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export function EditHolidayModal({
  open,
  onClose,
  onSaved,
  event,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  event: EventItem | null;
}) {
  const {
    data,
    setData,
    put,
    processing,
    errors,
    reset,
    delete: destroy,
  } = useForm<Holiday>({
    name: '',
    date: '',
    is_recurring: false,
    type: 'company',
  });

  useEffect(() => {
    if (!open || !event || event.entity !== 'holiday') return;
    setData({
      name: event.title || '',
      date: event.date || '',
      is_recurring: !!event.meta?.is_recurring,
      type: event.meta.holiday_type || 'company',
    });
  }, [open, event, setData]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || event.entity !== 'holiday') return;
    put(safeRoute('hr.leaves.holidays.update', event.entity_id), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  const handleDelete = async () => {
    if (!event || event.entity !== 'holiday') return;
    if (!await showConfirm('Delete this holiday?')) return;
    destroy(safeRoute('hr.leaves.holidays.destroy', event.entity_id), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Holiday</h2>
        <button
          type="button"
          onClick={handleClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium">Name</label>
            <input
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.name}
              onChange={(e) => setData('name', e.target.value)}
            />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Date</label>
            <input
              type="date"
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.date}
              onChange={(e) => setData('date', e.target.value)}
            />
            {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!data.is_recurring}
                onChange={(e) => setData('is_recurring', e.target.checked)}
              />
              <span>Recurring annually</span>
            </label>
            <label className="text-sm">
              <span className="mr-2">Type</span>
              <select
                className="border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={data.type}
                onChange={(e) => setData('type', e.target.value as 'company' | 'public')}
              >
                <option value="company">Company</option>
                <option value="public">Public</option>
              </select>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 text-sm rounded-md bg-red-700 text-white hover:bg-red-800"
              disabled={processing}
            >
              Delete
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
            >
              {processing ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
