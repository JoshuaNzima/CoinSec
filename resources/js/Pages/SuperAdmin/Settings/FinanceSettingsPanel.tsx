import React from 'react';
import { Link } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';

export type FinanceDefaults = {
  guard_absence_deduction_per_day: number;
  staff_absence_deduction_per_day: number;
  overtime_multiplier_default: number;
};

export type PayProfile = {
  id: number;
  payee_type: 'guard' | 'user';
  payee_id: number;
  payroll_group: string;
  monthly_salary: string | number;
  overtime_multiplier?: string | number | null;
  advance_amount?: string | number | null;
  allowances?: unknown;
  absence_deduction_per_day?: string | number | null;
};

type PayeeOption = { id: number; label: string };

interface FinanceSettingsPanelProps {
  defaults: FinanceDefaults;
  setDefaults: React.Dispatch<React.SetStateAction<FinanceDefaults>>;
  profiles: PayProfile[];
  setProfiles: React.Dispatch<React.SetStateAction<PayProfile[]>>;
  newProfile: PayProfile;
  setNewProfile: React.Dispatch<React.SetStateAction<PayProfile>>;
  payeeOptions?: { guards: PayeeOption[]; users: PayeeOption[] };
  payrollGroups: Record<string, string>;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  submitDefaults: (event: React.FormEvent) => void;
  submitNewProfile: (event: React.FormEvent) => void;
  updateProfile: (profile: PayProfile) => void;
  deleteProfile: (id: number) => void;
}

export default function FinanceSettingsPanel({
  defaults,
  setDefaults,
  profiles,
  setProfiles,
  newProfile,
  setNewProfile,
  payeeOptions,
  payrollGroups,
  loading,
  errors,
  submitDefaults,
  submitNewProfile,
  updateProfile,
  deleteProfile,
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

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Pay Profiles</h2>
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
          Paygroup rates are the default monthly salaries. A nonzero monthly salary saved on a pay profile is a manual
          override; set it to 0 to use the paygroup default.
        </p>
        <form onSubmit={submitNewProfile} className="grid grid-cols-1 md:grid-cols-6 gap-3 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
            <select
              value={newProfile.payee_type}
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, payee_type: event.target.value as PayProfile['payee_type'] }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              <option value="guard">Guard</option>
              <option value="user">Staff</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payroll Group</label>
            <select
              value={newProfile.payroll_group}
              onChange={(event) => setNewProfile((profile) => ({ ...profile, payroll_group: event.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            >
              {Object.entries(payrollGroups).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Payee</label>
            <input
              list={newProfile.payee_type === 'guard' ? 'guards-list' : 'users-list'}
              placeholder={
                newProfile.payee_type === 'guard' ? 'Search guard by name or ID' : 'Search staff by name or ID'
              }
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, payee_id: Number(event.target.value || 0) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            <datalist id="guards-list">
              {(payeeOptions?.guards ?? []).map((option) => (
                <option key={option.id} value={option.id} label={option.label} />
              ))}
            </datalist>
            <datalist id="users-list">
              {(payeeOptions?.users ?? []).map((option) => (
                <option key={option.id} value={option.id} label={option.label} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Monthly Salary Override (0 = paygroup default)
            </label>
            <input
              type="number"
              step="0.01"
              value={Number(newProfile.monthly_salary)}
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, monthly_salary: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Legacy OT Multiplier</label>
            <input
              type="number"
              step="0.01"
              value={Number(newProfile.overtime_multiplier ?? 1.5)}
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, overtime_multiplier: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Workbook-group runs count OT as day-equivalent units at the daily rate.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Advance</label>
            <input
              type="number"
              step="0.01"
              value={Number(newProfile.advance_amount ?? 0)}
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, advance_amount: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Absence Deduction/Day</label>
            <input
              type="number"
              step="0.01"
              value={Number(newProfile.absence_deduction_per_day ?? 0)}
              onChange={(event) =>
                setNewProfile((profile) => ({ ...profile, absence_deduction_per_day: Number(event.target.value) }))
              }
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div className="md:col-span-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Allowances (JSON)</label>
            <textarea
              value={
                typeof newProfile.allowances === 'string'
                  ? newProfile.allowances
                  : JSON.stringify(newProfile.allowances ?? [])
              }
              onChange={(event) => setNewProfile((profile) => ({ ...profile, allowances: event.target.value }))}
              className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              rows={2}
            />
          </div>
          {errors.newProfile && (
            <div className="md:col-span-6 text-sm text-red-600 dark:text-red-400">{errors.newProfile}</div>
          )}
          <div className="md:col-span-6 pt-2">
            <button
              type="submit"
              disabled={loading.newProfile}
              className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading.newProfile && (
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
              {loading.newProfile ? 'Adding...' : 'Add Profile'}
            </button>
          </div>
        </form>

        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600 dark:text-gray-300">
                <th className="px-2 py-2">ID</th>
                <th className="px-2 py-2">Type</th>
                <th className="px-2 py-2">Payee</th>
                <th className="px-2 py-2">Payroll Group</th>
                <th className="px-2 py-2">Salary Override</th>
                <th className="px-2 py-2">OT</th>
                <th className="px-2 py-2">Advance</th>
                <th className="px-2 py-2">Absence</th>
                <th className="px-2 py-2">Allowances (JSON)</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {profiles.map((profile) => (
                <tr key={profile.id} className="text-gray-900 dark:text-gray-100">
                  <td className="px-2 py-2">{profile.id}</td>
                  <td className="px-2 py-2 capitalize">{profile.payee_type}</td>
                  <td className="px-2 py-2">#{profile.payee_id}</td>
                  <td className="px-2 py-2">
                    <select
                      value={profile.payroll_group}
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id ? { ...item, payroll_group: event.target.value } : item,
                          ),
                        )
                      }
                      className="min-w-52 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    >
                      {Object.entries(payrollGroups).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={Number(profile.monthly_salary)}
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id ? { ...item, monthly_salary: Number(event.target.value) } : item,
                          ),
                        )
                      }
                      className="w-32 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={Number(profile.overtime_multiplier ?? 1.5)}
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id
                              ? { ...item, overtime_multiplier: Number(event.target.value) }
                              : item,
                          ),
                        )
                      }
                      className="w-24 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={Number(profile.advance_amount ?? 0)}
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id ? { ...item, advance_amount: Number(event.target.value) } : item,
                          ),
                        )
                      }
                      className="w-28 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={Number(profile.absence_deduction_per_day ?? 0)}
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id
                              ? { ...item, absence_deduction_per_day: Number(event.target.value) }
                              : item,
                          ),
                        )
                      }
                      className="w-28 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <textarea
                      value={
                        typeof profile.allowances === 'string'
                          ? profile.allowances
                          : JSON.stringify(profile.allowances ?? [])
                      }
                      onChange={(event) =>
                        setProfiles((previous) =>
                          previous.map((item) =>
                            item.id === profile.id ? { ...item, allowances: event.target.value } : item,
                          ),
                        )
                      }
                      className="w-80 h-16 rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900"
                    />
                  </td>
                  <td className="px-2 py-2 space-x-2">
                    <button
                      onClick={() => updateProfile(profile)}
                      disabled={loading[`profile_${profile.id}`]}
                      className="px-3 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-1"
                    >
                      {loading[`profile_${profile.id}`] && (
                        <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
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
                      {loading[`profile_${profile.id}`] ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      onClick={() => deleteProfile(profile.id)}
                      disabled={loading[`delete_profile_${profile.id}`]}
                      className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {loading[`delete_profile_${profile.id}`] ? '...' : 'Delete'}
                    </button>
                    {errors[`profile_${profile.id}`] && (
                      <span className="text-xs text-red-600 dark:text-red-400">{errors[`profile_${profile.id}`]}</span>
                    )}
                    {errors[`delete_profile_${profile.id}`] && (
                      <span className="text-xs text-red-600 dark:text-red-400">
                        {errors[`delete_profile_${profile.id}`]}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
