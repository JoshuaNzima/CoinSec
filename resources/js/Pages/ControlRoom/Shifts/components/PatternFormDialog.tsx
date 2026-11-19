import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { patternRoutes } from '../patternRoutes';
import { PATTERN_WEEKDAYS, weekdayName } from '../patternDisplay';
import type {
  PatternFormData,
  PatternGuardOption,
  PatternRotaTemplateOption,
  PatternShiftTemplateOption,
  PatternSiteOption,
  ShiftPatternRow,
} from '../patternTypes';

interface PatternFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** The pattern being edited, or null to create a new one. */
  pattern: ShiftPatternRow | null;
  guards: PatternGuardOption[];
  shiftTemplates: PatternShiftTemplateOption[];
  sites: PatternSiteOption[];
  rotaTemplates: PatternRotaTemplateOption[];
  /** The shift-type vocabulary the server accepts. */
  shiftTypes: string[];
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
    client_site_id: pattern.client_site_id ?? '',
    off_day_mode: pattern.rota_template_id === null ? 'weekly' : 'rota_template',
    default_off_day: pattern.default_off_day ?? '',
    shift_type: pattern.shift_type,
    effective_from: pattern.effective_from?.substring(0, 10) ?? '',
    effective_to: pattern.effective_to?.substring(0, 10) ?? '',
    is_active: pattern.is_active,
    notes: pattern.notes ?? '',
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
  shiftTemplates,
  sites,
  rotaTemplates,
  shiftTypes,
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
  const selectedRota = rotaTemplates.find((template) => template.id === selectedGuard?.rota_template_id);
  const selectedTemplate = shiftTemplates.find((template) => template.id === Number(data.schedule_shift_id));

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
          {pattern ? 'Edit Shift Pattern' : 'New Shift Pattern'}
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
                  off_day_mode: guard?.rota_template_id ? 'rota_template' : 'weekly',
                  default_off_day: guard?.default_off_day ?? '',
                });
              }}
              disabled={processing}
            >
              <option value="">Select a guard</option>
              {guards.map((guard) => (
                <option key={guard.id} value={guard.id}>
                  {guard.name}
                  {guard.employee_id ? ` (${guard.employee_id})` : ''}
                </option>
              ))}
            </select>
            {errors.guard_id && <p className="text-sm text-red-600">{errors.guard_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Shift Template</label>
            <select
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.schedule_shift_id}
              onChange={(event) =>
                setData('schedule_shift_id', event.target.value ? Number(event.target.value) : '')
              }
              disabled={processing}
            >
              <option value="">No template (generates nothing)</option>
              {shiftTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                  {template.start_time && template.end_time
                    ? ` (${template.start_time} - ${template.end_time})`
                    : ''}
                </option>
              ))}
            </select>
            {errors.schedule_shift_id && <p className="text-sm text-red-600">{errors.schedule_shift_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Shift Type</label>
            <select
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.shift_type}
              onChange={(event) => setData('shift_type', event.target.value)}
              disabled={processing}
            >
              {shiftTypes.map((shiftType) => (
                <option key={shiftType} value={shiftType}>
                  {shiftType.charAt(0).toUpperCase() + shiftType.slice(1)}
                </option>
              ))}
            </select>
            {errors.shift_type && <p className="text-sm text-red-600">{errors.shift_type}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">
              Site <span className="font-normal text-gray-500 dark:text-gray-400">(optional)</span>
            </label>
            <select
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.client_site_id}
              onChange={(event) => setData('client_site_id', event.target.value ? Number(event.target.value) : '')}
              disabled={processing}
            >
              <option value="">Follow the guard's active assignment</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
            {errors.client_site_id && <p className="text-sm text-red-600">{errors.client_site_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Effective From</label>
            <input
              type="date"
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.effective_from}
              onChange={(event) => setData('effective_from', event.target.value)}
              disabled={processing}
            />
            {errors.effective_from && <p className="text-sm text-red-600">{errors.effective_from}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">
              Effective To <span className="font-normal text-gray-500 dark:text-gray-400">(optional)</span>
            </label>
            <input
              type="date"
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.effective_to}
              onChange={(event) => setData('effective_to', event.target.value)}
              disabled={processing}
            />
            {errors.effective_to && <p className="text-sm text-red-600">{errors.effective_to}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-900 dark:text-gray-100">Notes</label>
            <textarea
              rows={3}
              className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              value={data.notes}
              onChange={(event) => setData('notes', event.target.value)}
              disabled={processing}
            />
            {errors.notes && <p className="text-sm text-red-600">{errors.notes}</p>}
          </div>

          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              <input
                type="checkbox"
                checked={Boolean(data.is_active)}
                onChange={(event) => setData('is_active', event.target.checked)}
                disabled={processing}
              />
              Active (the roster builds from this pattern)
            </label>
          </div>

          {selectedGuard && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm sm:col-span-2 dark:border-gray-800 dark:bg-gray-950/60">
              <div className="flex items-center gap-2 font-medium text-gray-700 dark:text-gray-200">
                <IconMapper name="CalendarOff" size={16} />
                Weekly off day
              </div>
              {selectedGuard.rota_template_id ? (
                <label className="mt-3 block text-sm font-medium text-gray-900 dark:text-gray-100">
                  Off-day schedule
                  <select
                    className="mt-1 w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    value={data.off_day_mode}
                    onChange={(event) =>
                      setData('off_day_mode', event.target.value as PatternFormData['off_day_mode'])
                    }
                    disabled={processing}
                  >
                    <option value="rota_template">
                      Keep rota template{selectedRota ? `: ${selectedRota.name}` : ''}
                    </option>
                    <option value="weekly">Replace with one weekly off day</option>
                  </select>
                </label>
              ) : null}

              {data.off_day_mode === 'weekly' ? (
                <label className="mt-3 block text-sm font-medium text-gray-900 dark:text-gray-100">
                  Day off
                  <select
                    className="mt-1 w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    value={data.default_off_day}
                    onChange={(event) =>
                      setData('default_off_day', event.target.value === '' ? '' : Number(event.target.value))
                    }
                    disabled={processing}
                  >
                    <option value="">No recurring day off</option>
                    {PATTERN_WEEKDAYS.map((weekday, index) => (
                      <option key={weekday} value={index}>
                        {weekday}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="mt-2 text-gray-500 dark:text-gray-400">
                  {selectedRota
                    ? `The assigned rota template marks ${selectedRota.off_weekdays.map(weekdayName).join(', ') || 'no days'} off.`
                    : 'The guard’s assigned rota template remains in effect.'}
                </p>
              )}

              {data.off_day_mode === 'weekly' && selectedGuard.rota_template_id ? (
                <p className="mt-2 text-amber-700 dark:text-amber-300">
                  Saving replaces the assigned rota template for this guard.
                </p>
              ) : (
                <p className="mt-2 text-gray-500 dark:text-gray-400">
                  This weekly setting applies to the selected guard. Date-specific roster off-days can still be
                  added or changed in the weekly planner.
                </p>
              )}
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
              disabled={processing || !data.guard_id || !data.effective_from}
              className="rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-600 disabled:opacity-50"
            >
              {processing ? 'Saving...' : pattern ? 'Save Pattern' : 'Create Pattern'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
