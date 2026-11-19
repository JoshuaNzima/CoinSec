import React, { useMemo } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { Input } from '@/Components/ui/input';
import type { PageProps } from '@/types';
import { Textarea } from '@/Components/ui/textarea';
import Select from '@/Components/Select';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import DatePicker from '@/Components/DatePicker';
import { safeRoute } from '@/utils/route';
import type { ShiftTypeOption } from '@/types/supervisor';

/**
 * Shift form, shared by the legacy `/shifts` resource and the supervisor
 * shift manager (Supervisor Improvement Plan, Phase 5.2).
 *
 * The routes are props rather than hardcoded `shifts.store` / `shifts.update`
 * calls, so the supervisor surface reuses this component instead of forking a
 * second one that would drift from it.
 *
 * `mode` selects the field set:
 *   - 'full' (default, legacy): guard, site, date, type, explicit start/end
 *     times and status, as the legacy ShiftController expects.
 *   - 'supervisor': the two shift types only. Start and end times are derived
 *     from config/shifts.php, so they are shown as a read-only hint and never
 *     submitted (decision 6 - there is one definition of a day shift).
 */

type GuardOption = {
  id: number | string;
  name?: string;
  label?: string;
  employee_id?: string | null;
};

type SiteOption = {
  id: number | string;
  name?: string;
  label?: string;
  client_name?: string | null;
};

export type ShiftFormInitial = {
  id: number;
  guard_id?: number | null;
  client_site_id?: number | null;
  date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  shift_type?: string | null;
  status?: string | null;
  instructions?: string | null;
  notes?: string | null;
};

type ShiftFormData = {
  guard_id: string;
  client_site_id: string;
  date: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  status: string;
  instructions: string;
  notes: string;
  assign_site: boolean;
  assignment_type: string;
};

const DEFAULT_SHIFT_TYPES: ShiftTypeOption[] = [
  { value: 'day', label: 'Day', start_time: '06:00', end_time: '18:00' },
  { value: 'night', label: 'Night', start_time: '18:00', end_time: '06:00' },
];

interface Props {
  shift?: ShiftFormInitial | null;
  guards?: GuardOption[];
  sites?: SiteOption[];
  shiftTypes?: ShiftTypeOption[];
  mode?: 'full' | 'supervisor';
  storeRoute?: string;
  /**
   * Base URL the edit id is appended to. Only use this when the update route
   * carries no required parameter (a bare resource index).
   */
  updateRoute?: string;
  /**
   * Builds the full update URL for one shift id. Use this whenever the update
   * route carries a required `{shift}` parameter: `safeRoute()` returns '#'
   * when a required parameter is missing, so the base-URL fallback cannot
   * produce a working link for such a route.
   */
  updateUrlFor?: (id: number) => string;
  onSuccess?: () => void;
  onCancel?: () => void;
  className?: string;
}

/** `2026-09-16T00:00:00Z` and `2026-09-16` both become `2026-09-16`. */
function toDateInput(value?: string | null): string {
  if (!value) {
    return '';
  }

  return value.slice(0, 10);
}

/** `06:00:00` and `06:00` both become `06:00`. */
function toTimeInput(value?: string | null): string {
  if (!value) {
    return '';
  }

  return value.slice(0, 5);
}

const ShiftForm: React.FC<Props> = ({
  shift = null,
  guards = [],
  sites = [],
  shiftTypes = DEFAULT_SHIFT_TYPES,
  mode = 'full',
  storeRoute = safeRoute('shifts.store'),
  updateRoute = safeRoute('shifts.update'),
  updateUrlFor,
  onSuccess,
  onCancel,
  className = '',
}) => {
  const isSupervisorMode = mode === 'supervisor';

  // The controller reports lifecycle refusals (start/end/cancel/delete) under
  // the 'shift' key, which is not a form field, so it is read from the page
  // props rather than from useForm's per-field errors.
  const pageErrors = usePage<PageProps>().props.errors;

  const { data, setData, post, put, processing, errors } = useForm<ShiftFormData>({
    guard_id: shift?.guard_id ? String(shift.guard_id) : '',
    client_site_id: shift?.client_site_id ? String(shift.client_site_id) : '',
    date: toDateInput(shift?.date),
    shift_type: shift?.shift_type ?? shiftTypes[0]?.value ?? 'day',
    start_time: toTimeInput(shift?.start_time),
    end_time: toTimeInput(shift?.end_time),
    status: shift?.status ?? 'scheduled',
    instructions: shift?.instructions ?? '',
    notes: shift?.notes ?? '',
    assign_site: false,
    assignment_type: 'permanent',
  });

  const selectedType = useMemo(
    () => shiftTypes.find((type) => type.value === data.shift_type) ?? null,
    [shiftTypes, data.shift_type],
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const options = onSuccess ? { onSuccess } : {};

    if (shift) {
      const updateUrl = updateUrlFor ? updateUrlFor(shift.id) : updateRoute.replace(/\/$/, '') + `/${shift.id}`;

      put(updateUrl, options);
      return;
    }

    post(storeRoute, options);
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
        <div>
          <Select
            label="Guard"
            name="guard_id"
            value={data.guard_id}
            onChange={(event) => setData('guard_id', event.target.value)}
            required
          >
            <option value="">Select a guard</option>
            {guards.map((guard) => (
              <option key={guard.id} value={guard.id}>
                {guard.label ?? guard.name}
              </option>
            ))}
          </Select>
          <InputError message={errors.guard_id} />
        </div>

        <div>
          <Select
            label="Site"
            name="client_site_id"
            value={data.client_site_id}
            onChange={(event) => setData('client_site_id', event.target.value)}
            required
          >
            <option value="">Select a site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.label ?? site.name}
              </option>
            ))}
          </Select>
          <InputError message={errors.client_site_id} />
        </div>

        <div>
          <DatePicker
            label="Date"
            selected={data.date ? new Date(data.date) : null}
            onChange={(date) => setData('date', date ? toDateInput(date.toISOString()) : '')}
            required
            className="w-full"
          />
          <InputError message={errors.date} />
        </div>

        <div>
          <Select
            label="Shift Type"
            name="shift_type"
            value={data.shift_type}
            onChange={(event) => setData('shift_type', event.target.value)}
            required
          >
            {shiftTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {isSupervisorMode ? `${type.label} (${type.start_time}-${type.end_time})` : `${type.label} Shift`}
              </option>
            ))}
          </Select>
          {isSupervisorMode && selectedType ? (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Runs {selectedType.start_time} to {selectedType.end_time}, from config/shifts.php.
            </p>
          ) : null}
          <InputError message={errors.shift_type} />
        </div>

        {!isSupervisorMode ? (
          <>
            <div>
              <Input
                type="time"
                name="start_time"
                value={data.start_time}
                onChange={(event) => setData('start_time', event.target.value)}
                required
              />
              <InputError message={errors.start_time} />
            </div>

            <div>
              <Input
                type="time"
                name="end_time"
                value={data.end_time}
                onChange={(event) => setData('end_time', event.target.value)}
                required
              />
              <InputError message={errors.end_time} />
            </div>

            <div>
              <Select
                label="Status"
                name="status"
                value={data.status}
                onChange={(event) => setData('status', event.target.value)}
                required
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
              <InputError message={errors.status} />
            </div>
          </>
        ) : null}
      </div>

      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-200" htmlFor="shift-instructions">
          Instructions
        </label>
        <Textarea
          id="shift-instructions"
          name="instructions"
          value={data.instructions}
          onChange={(event) => setData('instructions', event.target.value)}
          rows={3}
          className="mt-1"
          placeholder="Post orders or anything the guard must know for this shift."
        />
        <InputError message={errors.instructions} />
      </div>

      {isSupervisorMode ? (
        <>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200" htmlFor="shift-notes">
              Notes
            </label>
            <Textarea
              id="shift-notes"
              name="notes"
              value={data.notes}
              onChange={(event) => setData('notes', event.target.value)}
              rows={2}
              className="mt-1"
              placeholder="Internal notes about this shift."
            />
            <InputError message={errors.notes} />
          </div>

          {!shift ? (
            <div className="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={data.assign_site}
                  onChange={(event) => setData('assign_site', event.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-700"
                />
                Post this guard to the site as well
              </label>

              {data.assign_site ? (
                <Select
                  label="Assignment type"
                  name="assignment_type"
                  value={data.assignment_type}
                  onChange={(event) => setData('assignment_type', event.target.value)}
                >
                  <option value="permanent">Permanent</option>
                  <option value="temporary">Temporary</option>
                </Select>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      <InputError message={pageErrors?.shift} />

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-900"
          >
            Cancel
          </button>
        ) : null}
        <PrimaryButton type="submit" disabled={processing}>
          {shift ? 'Update Shift' : 'Create Shift'}
        </PrimaryButton>
      </div>
    </form>
  );
};

export default ShiftForm;
