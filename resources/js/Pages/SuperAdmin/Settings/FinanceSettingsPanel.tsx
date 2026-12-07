import React from 'react';
import { Link } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

export type FinanceDefaults = {
  guard_absence_deduction_per_day: number;
  staff_absence_deduction_per_day: number;
  overtime_multiplier_default: number;
};

interface FinanceSettingsPanelProps {
  defaults: FinanceDefaults;
  setDefaults: React.Dispatch<React.SetStateAction<FinanceDefaults>>;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  submitDefaults: (event: React.FormEvent) => void;
}

export default function FinanceSettingsPanel({
  defaults,
  setDefaults,
  loading,
  errors,
  submitDefaults,
}: FinanceSettingsPanelProps) {
  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Payroll Defaults</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Set the default deductions and overtime multiplier used by payroll runs.
            </p>
          </div>
          <Link
            href={safeRoute('finance.settings')}
            className="inline-flex min-h-10 items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            More finance settings
          </Link>
          <Link
            href={safeRoute('hr.payroll.profiles')}
            className="inline-flex min-h-10 items-center rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Manage payroll salaries
          </Link>
        </div>
        <form onSubmit={submitDefaults} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Guard Absence Deduction/Day (MWK)
            </label>
            <input
              type="number"
              step="0.01"
              value={defaults.guard_absence_deduction_per_day}
              onChange={(event) =>
                setDefaults((value) => ({ ...value, guard_absence_deduction_per_day: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Staff Absence Deduction/Day (MWK)
            </label>
            <input
              type="number"
              step="0.01"
              value={defaults.staff_absence_deduction_per_day}
              onChange={(event) =>
                setDefaults((value) => ({ ...value, staff_absence_deduction_per_day: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Legacy combined-run OT multiplier
            </label>
            <input
              type="number"
              step="0.01"
              value={defaults.overtime_multiplier_default}
              onChange={(event) =>
                setDefaults((value) => ({ ...value, overtime_multiplier_default: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Workbook-group runs count OT as day-equivalent units at the daily rate.
            </p>
          </div>
          {errors.payrollDefaults && (
            <div className="md:col-span-3 text-sm text-red-600 dark:text-red-400">{errors.payrollDefaults}</div>
          )}
          <div className="md:col-span-3 pt-2">
            <button
              type="submit"
              disabled={loading.payrollDefaults}
              className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading.payrollDefaults && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              )}
              {loading.payrollDefaults ? 'Saving...' : 'Save Defaults'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
