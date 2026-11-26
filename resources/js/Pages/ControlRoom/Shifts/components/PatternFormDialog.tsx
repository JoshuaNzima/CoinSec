import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { patternRoutes } from '../patternRoutes';
import { PATTERN_WEEKDAYS } from '../patternDisplay';
import type {
  PatternFormData,
  PatternGuardOption,
  PatternShiftTemplateOption,
  ShiftPatternRow,
} from '../patternTypes';

interface PatternFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** The pattern being edited, or null to create a new one. */
  pattern: ShiftPatternRow | null;
  guards: PatternGuardOption[];
  assignedGuardIds: number[];
  shiftTemplates: PatternShiftTemplateOption[];
}

/** The three controls the form offers, pre-filled from the pattern being edited. */
function formDataFrom(pattern: ShiftPatternRow | null): PatternFormData {
  if (!pattern) {
    return {
      guard_id: '',
      schedule_shift_id: '',
      client_site_id: '',
      off_day_mode: 'weekly',
      default_off_day: '',
      shift_type: 'day',
      effective_from: new Date().toISOString().substring(0, 10),
      effective_to: '',
      is_active: true,
      notes: '',
    };
  }

  return {
    guard_id: pattern.guard_id,
    schedule_shift_id: pattern.schedule_shift_id ?? '',
    client_site_id: '',
    off_day_mode: 'weekly',
    default_off_day: pattern.default_off_day ?? '',
    shift_type: 'day',
    effective_from: pattern.effective_from?.substring(0, 10) ?? '',
    effective_to: '',
    is_active: true,
    notes: '',
  };
}

/**
 * Set or edit one guard's standing shift pattern and recurring off-day mode.
 *
 * Creating and editing share this dialog because they share every field and
 * every rule; only the verb and the endpoint differ. The dialog can preserve
 * the guard's assigned rota template or explicitly replace it with one weekly
 * off day, while the roster planner continues to manage date-specific changes.
 */
export default function PatternFormDialog({
  open,
  onClose,
  pattern,
  guards,
  assignedGuardIds,
  shiftTemplates,
}: PatternFormDialogProps) {
  const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<PatternFormData>(
    formDataFrom(pattern),
  );

  // Re-seed the form whenever the dialog opens for a different row.
  useEffect(() => {
    if (!open) return;
    clearErrors();
    const seeded = formDataFrom(pattern);
    Object.entries(seeded).forEach(([key, value]) => {
      setData(key as keyof PatternFormData, value as never);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pattern?.id]);

  const selectedGuard = guards.find((guard) => guard.id === Number(data.guard_id));
  const selectedTemplate = shiftTemplates.find((template) => template.id === Number(data.schedule_shift_id));
  const selectableGuards = pattern
    ? guards
    : guards.filter((guard) => !assignedGuardIds.includes(guard.id));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onClose();
      },
    };

    if (pattern) {
      put(patternRoutes.update(pattern.id), options);
    } else {
      post(patternRoutes.store(), options);
    }
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="flex items-center justify-between border-b bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
          <IconMapper name="Repeat" size={20} className="text-coin-600 dark:text-coin-400" />
          {pattern ? 'Edit Guard Schedule' : 'Set Guard Schedule'}
        </h2>
        <button
          type="button"
          onClick={handleClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100"
        >
          <IconMapper name="X" size={20} />
        </button>
      </div>

      <div className="bg-white px-6 py-4 dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={submit}>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Guard</label>
            <select
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.guard_id}
              onChange={(event) => {
                const guardId = event.target.value ? Number(event.target.value) : '';
                const guard = guards.find((option) => option.id === guardId);
                setData({
                  ...data,
                  guard_id: guardId,
                  off_day_mode: 'weekly',
                  default_off_day: guard?.default_off_day ?? '',
                });
              }}
              disabled={processing}
            >
              <option value="">Select a guard</option>
              {selectableGuards.map((guard) => (
                <option key={guard.id} value={guard.id}>
                  {guard.name}
                  {guard.employee_id ? ` (${guard.employee_id})` : ''}
                </option>
              ))}
              {selectableGuards.length === 0 && <option value="" disabled>No unassigned permanent guards</option>}
            </select>
            {errors.guard_id && <p className="text-sm text-red-600">{errors.guard_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Shift time</label>
            <select
              required
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.schedule_shift_id}
              onChange={(event) => {
                const id = event.target.value ? Number(event.target.value) : '';
                const template = typeof id === 'number'
                  ? shiftTemplates.find((option) => option.id === id)
                  : undefined;
                setData({
                  ...data,
                  schedule_shift_id: id,
                  shift_type: template?.shift_type ?? 'day',
                });
              }}
              disabled={processing}
            >
              <option value="">Choose a shift time</option>
              {shiftTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {template.start_time && template.end_time
                    ? ` (${template.start_time} - ${template.end_time}, ${template.shift_type})`
                    : ''}
                </option>
              ))}
            </select>
            {errors.schedule_shift_id && <p className="text-sm text-red-600">{errors.schedule_shift_id}</p>}
          </div>

          {selectedGuard && (
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                Weekly day off
                <select
                  required
                  className="mt-1 w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                  value={data.default_off_day}
                  onChange={(event) =>
                    setData('default_off_day', event.target.value === '' ? '' : Number(event.target.value))
                  }
                  disabled={processing}
                >
                  <option value="">Choose a day off</option>
                  {PATTERN_WEEKDAYS.map((weekday, index) => (
                    <option key={weekday} value={index}>{weekday}</option>
                  ))}
                </select>
              </label>
              {errors.default_off_day && <p className="text-sm text-red-600">{errors.default_off_day}</p>}
            </div>
          )}

          {selectedTemplate && (
            <p className="text-xs text-gray-500 sm:col-span-2 dark:text-gray-400">
              Working hours come from <span className="font-medium">{selectedTemplate.name}</span>: it supplies the
              start and end times the roster writes.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing || !data.guard_id || !data.schedule_shift_id || data.default_off_day === ''}
              className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50"
            >
              {processing ? 'Saving...' : pattern ? 'Save schedule' : 'Set schedule'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
