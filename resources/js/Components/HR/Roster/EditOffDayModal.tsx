import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { safeRoute } from '@/utils/route';
import type { OffDayEvent, OffDayFormData } from '@/Pages/HR/Roster/types';
import { showConfirm } from '@/Components/ui/dialog-service';


export function EditOffDayModal({
  open,
  onClose,
  onSaved,
  event,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  event: OffDayEvent | null;
}) {
  const {
    data,
    setData,
    put,
    processing,
    errors,
    reset,
    delete: destroy,
  } = useForm<OffDayFormData>({
    guard_id: 0,
    start_date: '',
    end_date: '',
    reason: '',
  });

  useEffect(() => {
    if (!open || !event) return;
    setData({
      guard_id: event.meta.guard_id,
      start_date: event.meta.start_date || event.date,
      end_date: event.meta.end_date || '',
      reason: event.meta.reason || '',
    });
  }, [open, event, setData]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    put(safeRoute('hr.leaves.off-days.update', event.entity_id), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onSaved();
      },
    });
  };

  const handleDelete = async () => {
    if (!event || !await showConfirm('Delete this off day?')) return;
    destroy(safeRoute('hr.leaves.off-days.destroy', event.entity_id), {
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
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Off Day</h2>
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
            <label className="block text-sm font-medium">Guard</label>
            <input
              value={event?.meta.guard?.name || 'Guard'}
              disabled
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Start Date</label>
            <input
              type="date"
              required
              value={data.start_date}
              onChange={(e) => setData('start_date', e.target.value)}
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            />
            {errors.start_date && <p className="text-xs text-red-600 mt-1">{errors.start_date}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">End Date</label>
            <input
              type="date"
              value={data.end_date}
              onChange={(e) => setData('end_date', e.target.value)}
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            />
            {errors.end_date && <p className="text-xs text-red-600 mt-1">{errors.end_date}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium">Reason (optional)</label>
            <input
              value={data.reason}
              onChange={(e) => setData('reason', e.target.value)}
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            />
            {errors.reason && <p className="text-xs text-red-600 mt-1">{errors.reason}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={processing}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={processing}
              className="px-4 py-2 text-sm rounded-md bg-red-700 text-white hover:bg-red-800"
            >
              Delete
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-4 py-2 text-sm rounded-md bg-coin-700 text-white hover:bg-coin-800"
            >
              {processing ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
