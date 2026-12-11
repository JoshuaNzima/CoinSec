import React, { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { safeRoute } from '@/utils/route';
import { countCalendarLeaveDays } from '@/Pages/HR/Roster/types';
import type { Employee, EmployeeLeave, LeaveType } from '@/Pages/HR/Roster/types';

export function AddLeaveModal({
  open,
  onClose,
  onSaved,
  requireReason = false,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  requireReason?: boolean;
}) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeeSearchError, setEmployeeSearchError] = useState<string | null>(null);
  const [employeeMeta, setEmployeeMeta] = useState({ page: 1, per_page: 50, has_more: false });
  const [excessWarning, setExcessWarning] = useState<string | null>(null);

  const { data, setData, post, processing, errors, reset } = useForm<
    EmployeeLeave & { confirm_excess_as_unpaid: boolean }
  >({
    employee_type: 'App\\Models\\Guards\\Guard',
    employee_id: 0,
    start_date: '',
    end_date: '',
    type: 'off_day',
    reason: '',
    status: 'approved',
    notes: '',
    confirm_excess_as_unpaid: false,
  });

  const clearExcessConfirmation = () => {
    setData('confirm_excess_as_unpaid', false);
    setExcessWarning(null);
  };

  // Debounced search effect
  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const timeout = setTimeout(() => {
      setLoadingEmployees(true);
      setEmployeeSearchError(null);
      const url = safeRoute('hr.employee-leaves.employees', {
        search: employeeSearch,
        page: 1,
        per_page: 50,
      });
      fetch(url, {
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            if (response.status === 403) {
              throw new Error('You do not have permission to search employees for leave management.');
            }
            throw new Error(`Employee search failed (error ${response.status}).`);
          }

          return response.json();
        })
        .then((json: { employees?: Employee[]; meta?: typeof employeeMeta }) => {
          if (!Array.isArray(json.employees)) {
            throw new Error('The employee search returned an invalid response.');
          }

          const list = json.employees;
          setEmployees(list);
          setEmployeeMeta(json.meta || { page: 1, per_page: 50, has_more: false });
          if (list.length && !data.employee_id) {
            setData('employee_id', list[0].id);
            setData('employee_type', list[0].model);
          }
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setEmployees([]);
          setEmployeeSearchError(
            error instanceof Error ? error.message : 'Employee search failed. Please try again.',
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoadingEmployees(false);
        });
    }, 300); // 300ms debounce

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [open, employeeSearch, data.employee_id, setData]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('hr.employee-leaves.store'), {
      onSuccess: () => {
        reset();
        setExcessWarning(null);
        onSaved();
      },
      onError: (validationErrors) => {
        if (validationErrors.confirm_excess_as_unpaid) {
          setExcessWarning(validationErrors.confirm_excess_as_unpaid);
        }
      },
    });
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add Employee Leave</h2>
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
            <label className="block text-sm font-medium">Employee</label>
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Search employees..."
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100 text-sm"
              />
              <select
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={`${data.employee_type}|${data.employee_id}`}
                onChange={(e) => {
                  const [type, id] = e.target.value.split('|');
                  setData('employee_type', type);
                  setData('employee_id', Number(id));
                  clearExcessConfirmation();
                }}
                disabled={loadingEmployees}
                size={Math.min(5, employees.length + 1)}
              >
                {loadingEmployees && <option>Loading...</option>}
                {employees.map((emp) => (
                  <option key={`${emp.model}|${emp.id}`} value={`${emp.model}|${emp.id}`}>
                    {emp.name} ({emp.type_label}) {emp.employee_id ? `- ${emp.employee_id}` : ''}
                  </option>
                ))}
                {!loadingEmployees && employeeMeta.has_more && (
                  <option disabled>Type to search more employees...</option>
                )}
              </select>
            </div>
            {employeeSearchError && (
              <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
                {employeeSearchError}
              </p>
            )}
            {errors.employee_id && <p className="text-xs text-red-600 mt-1">{errors.employee_id}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium">Leave Type</label>
            <select
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.type}
              onChange={(e) => {
                setData('type', e.target.value as LeaveType);
                clearExcessConfirmation();
              }}
            >
              <option value="off_day">Off Day</option>
              <option value="sick_leave">Sick Leave</option>
              <option value="annual_leave">Annual Leave</option>
              <option value="unpaid_leave">Unpaid Leave</option>
              <option value="maternity_leave">Maternity Leave</option>
              <option value="paternity_leave">Paternity Leave</option>
              <option value="bereavement_leave">Bereavement Leave</option>
            </select>
            {errors.type && <p className="text-xs text-red-600 mt-1">{errors.type}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Start Date</label>
              <input
                type="date"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={data.start_date}
                onChange={(e) => {
                  setData('start_date', e.target.value);
                  clearExcessConfirmation();
                }}
              />
              {errors.start_date && <p className="text-xs text-red-600 mt-1">{errors.start_date}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium">End Date</label>
              <input
                type="date"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={data.end_date || ''}
                onChange={(e) => {
                  setData('end_date', e.target.value);
                  clearExcessConfirmation();
                }}
              />
              {errors.end_date && <p className="text-xs text-red-600 mt-1">{errors.end_date}</p>}
            </div>
          </div>

          <p className="text-xs text-gray-600 dark:text-gray-400">
            Duration: {countCalendarLeaveDays(data.start_date, data.end_date)} calendar days.
          </p>

          <div>
            <label className="block text-sm font-medium">Reason {requireReason ? '(required)' : '(optional)'}</label>
            <input
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={data.reason || ''}
              onChange={(e) => setData('reason', e.target.value)}
              required={requireReason}
            />
            {errors.reason && <p className="text-xs text-red-600 mt-1">{errors.reason}</p>}
          </div>

          {excessWarning && (
            <label className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <input
                type="checkbox"
                checked={data.confirm_excess_as_unpaid}
                onChange={(event) => setData('confirm_excess_as_unpaid', event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded border-amber-400 text-coin-600 focus:ring-coin-500"
              />
              <span>
                <span role="alert" className="block">
                  {excessWarning}
                </span>
                Confirm to record the excess days as unpaid leave.
              </span>
            </label>
          )}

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
              disabled={processing || (excessWarning !== null && !data.confirm_excess_as_unpaid)}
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
