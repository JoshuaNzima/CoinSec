import React, { useEffect, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import IconMapper from '@/Components/IconMapper';
import type { PatternShiftTemplateOption } from '../patternTypes';
import { shiftRoutes } from '../shiftRoutes';

interface ShiftTimeForm {
  name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
}

const EMPTY_FORM: ShiftTimeForm = {
  name: '',
  shift_type: 'day',
  start_time: '06:00',
  end_time: '18:00',
};

const shiftTypes = ['day', 'night', 'morning', 'evening', 'custom'] as const;

export default function ShiftTimesSetup({
  templates,
  canManage,
}: {
  templates: PatternShiftTemplateOption[];
  canManage: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PatternShiftTemplateOption | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PatternShiftTemplateOption | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const form = useForm<ShiftTimeForm>({ ...EMPTY_FORM });

  useEffect(() => {
    if (!open) return;
    form.clearErrors();
    form.setData(editing ? {
      name: editing.name,
      shift_type: editing.shift_type,
      start_time: editing.start_time ?? '',
      end_time: editing.end_time ?? '',
    } : { ...EMPTY_FORM });
    // The form object changes every render; only reseed when the dialog target changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id]);

  const close = () => {
    if (form.processing) return;
    setOpen(false);
    setEditing(null);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const options = {
      preserveScroll: true,
      onSuccess: () => {
        setOpen(false);
        setEditing(null);
        form.reset();
      },
    };

    if (editing) {
      form.put(shiftRoutes.update(editing.id), options);
    } else {
      form.post(shiftRoutes.store(), options);
    }
  };

  const remove = () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    router.delete(shiftRoutes.destroy(pendingDelete.id), {
      preserveScroll: true,
      onSuccess: () => setPendingDelete(null),
      onError: (errors) => setDeleteError(errors.shift_template ?? 'Unable to delete this shift time.'),
      onFinish: () => setDeleting(false),
    });
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Shift times</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Define reusable shift hours once, then select them for permanent guards.
            </p>
          </div>
          {canManage && (
            <Button type="button" onClick={() => { setEditing(null); setOpen(true); }}>
              <IconMapper name="Plus" size={16} className="mr-2" />
              Add shift time
            </Button>
          )}
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {deleteError && (
            <p role="alert" className="sm:col-span-2 lg:col-span-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {deleteError}
            </p>
          )}
          {templates.map((template) => (
            <div key={template.id} className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-900 dark:text-gray-100">{template.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {template.start_time ?? '--:--'}–{template.end_time ?? '--:--'} · {template.shift_type}
                </p>
              </div>
              {canManage && <div className="flex shrink-0 gap-1">
                <Button type="button" variant="outline" size="sm" onClick={() => { setEditing(template); setOpen(true); }}>
                  Edit
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setPendingDelete(template)} aria-label={`Delete ${template.name}`}>
                  <IconMapper name="Trash2" size={15} />
                </Button>
              </div>}
            </div>
          ))}
          {templates.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">Add shift times before scheduling guards.</p>
          )}
        </CardContent>
      </Card>

      {canManage && <Modal show={open} onClose={close} maxWidth="lg">
        <div className="border-b px-6 py-4 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {editing ? 'Edit shift time' : 'Add shift time'}
          </h2>
        </div>
        <form onSubmit={submit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="shift-time-name" className="mb-1 block text-sm font-medium">Name</label>
            <input id="shift-time-name" required maxLength={255} value={form.data.name}
              onChange={(event) => form.setData('name', event.target.value)}
              className="w-full rounded-md border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-950" />
            {form.errors.name && <p className="mt-1 text-sm text-red-600">{form.errors.name}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="shift-time-start" className="mb-1 block text-sm font-medium">Start time</label>
              <input id="shift-time-start" required type="time" value={form.data.start_time}
                onChange={(event) => form.setData('start_time', event.target.value)}
                className="w-full rounded-md border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-950" />
              {form.errors.start_time && <p className="mt-1 text-sm text-red-600">{form.errors.start_time}</p>}
            </div>
            <div>
              <label htmlFor="shift-time-end" className="mb-1 block text-sm font-medium">End time</label>
              <input id="shift-time-end" required type="time" value={form.data.end_time}
                onChange={(event) => form.setData('end_time', event.target.value)}
                className="w-full rounded-md border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-950" />
              {form.errors.end_time && <p className="mt-1 text-sm text-red-600">{form.errors.end_time}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="shift-time-type" className="mb-1 block text-sm font-medium">Shift type</label>
            <select id="shift-time-type" value={form.data.shift_type}
              onChange={(event) => form.setData('shift_type', event.target.value)}
              className="w-full rounded-md border border-gray-200 bg-white p-2 capitalize dark:border-gray-700 dark:bg-gray-950">
              {shiftTypes.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            {form.errors.shift_type && <p className="mt-1 text-sm text-red-600">{form.errors.shift_type}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close} disabled={form.processing}>Cancel</Button>
            <Button type="submit" disabled={form.processing}>
              {form.processing ? 'Saving…' : editing ? 'Save changes' : 'Add shift time'}
            </Button>
          </div>
        </form>
      </Modal>}

      {canManage && <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => { if (!next) setPendingDelete(null); }}
        title={`Delete "${pendingDelete?.name ?? 'shift time'}"?`}
        description="A shift time already used by a guard schedule cannot be deleted."
        confirmLabel="Delete shift time"
        processing={deleting}
        onConfirm={remove}
      />}
    </>
  );
}
