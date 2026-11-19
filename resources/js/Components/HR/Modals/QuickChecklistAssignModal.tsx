import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { ModalForm } from './ModalForm';
import { safeRoute } from '@/utils/route';
import type { HrGuardOption } from './QuickOffDayModal';

interface ChecklistTemplateOption {
  id: number;
  name: string;
  type: string;
}

interface ChecklistFormData {
  guard_id: string;
  checklist_template_id: string;
  start_date: string;
}

interface QuickChecklistAssignModalProps {
  open: boolean;
  onClose: () => void;
  guards: HrGuardOption[];
  templates: ChecklistTemplateOption[];
}

export function QuickChecklistAssignModal({ open, onClose, guards, templates }: QuickChecklistAssignModalProps) {
  const form = useForm<ChecklistFormData>({
    guard_id: '',
    checklist_template_id: '',
    start_date: '',
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.post(safeRoute('hr.checklists.assign'), { onSuccess: onClose });
  };

  return (
    <ModalForm open={open} onClose={onClose} title="Assign Checklist">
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
        <div>
          <label className="block text-sm font-medium">Template</label>
          <select
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.checklist_template_id}
            onChange={(event) => form.setData('checklist_template_id', event.target.value)}
          >
            <option value="">Select template…</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name} • {template.type}
              </option>
            ))}
          </select>
          {form.errors.checklist_template_id && (
            <p className="text-xs text-red-600 mt-1">{form.errors.checklist_template_id}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium">Start Date</label>
          <input
            type="date"
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.start_date}
            onChange={(event) => form.setData('start_date', event.target.value)}
          />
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
            className="px-4 py-2 text-sm rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {form.processing ? 'Assigning…' : 'Assign'}
          </button>
        </div>
      </form>
    </ModalForm>
  );
}
