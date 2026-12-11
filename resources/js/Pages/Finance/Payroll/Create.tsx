import React from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import PayrollGroupTabs from '@/Components/Finance/Payroll/PayrollGroupTabs';
import EmptyState from '@/Components/ui/empty-state';

interface PayrollGroupOption {
  value: string;
  label: string;
  payee_count: number;
}

interface PayeeOption {
  id: number;
  name: string;
  department: string | null;
  payroll_group: string;
}

interface Props {
  payrollGroups: PayrollGroupOption[];
  payees: PayeeOption[];
  mode: 'guards' | 'staff';
}

export default function PayrollCreate({ payrollGroups, payees, mode }: Props) {
  const defaultGroup = payrollGroups.find((group) => group.payee_count > 0) ?? payrollGroups[0];
  const [payeeSearch, setPayeeSearch] = React.useState('');
  const { data, setData, post, processing, errors } = useForm({
    period_start: '',
    period_end: '',
    payroll_group: defaultGroup?.value ?? '',
    payee_type: mode === 'staff' ? 'user' : 'guard',
    payee_ids: payees.filter((payee) => payee.payroll_group === defaultGroup?.value).map((payee) => payee.id),
  });
  const filteredPayees = payees.filter((payee) =>
    [payee.name, payee.department, payrollGroups.find((group) => group.value === payee.payroll_group)?.label]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(payeeSearch.trim().toLowerCase())),
  );
  const selectedIds = new Set(data.payee_ids);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('finance.payroll.store'));
  };
  const changeGroup = (group: string) => {
    setData((current) => ({
      ...current,
      payroll_group: group,
      payee_ids: payees.filter((payee) => payee.payroll_group === group).map((payee) => payee.id),
    }));
  };
  const togglePayee = (id: number) => {
    setData(
      'payee_ids',
      selectedIds.has(id) ? data.payee_ids.filter((selectedId) => selectedId !== id) : [...data.payee_ids, id],
    );
  };
  const updateVisiblePayees = (selected: boolean) => {
    const visibleIds = new Set(filteredPayees.map((payee) => payee.id));
    setData(
      'payee_ids',
      selected
        ? Array.from(new Set([...data.payee_ids, ...visibleIds]))
        : data.payee_ids.filter((id) => !visibleIds.has(id)),
    );
  };

  return (
    <AuthenticatedLayout header="New Payroll Run">
      <Head title="New Payroll Run" />
      <PageContainer>
        <PageHeader title="Create payroll run" description="Choose a payee group and the period to process." />
        <PayrollGroupTabs mode={mode} />
        <div className="max-w-3xl w-full">
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
            Payees in the selected group are preselected. Review the list and add or remove people as needed; each
            payee&apos;s assigned group and salary profile determine their rate.
          </div>
          {payees.length === 0 && (
            <EmptyState
              variant="card"
              className="mb-4"
              title={`No active ${mode === 'staff' ? 'staff' : 'guards'} found for payroll`}
              description="Eligible payees must be active before a run can be created."
              action={
                <Link
                  href={`${safeRoute('finance.payroll.profiles')}?mode=${mode}`}
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
                >
                  Manage pay profiles
                </Link>
              }
            />
          )}
          <form
            onSubmit={submit}
            className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm shadow-black/5 space-y-4 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none"
          >
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Payroll Group *</label>
              <select
                required
                disabled={payrollGroups.length === 0}
                value={data.payroll_group}
                onChange={(e) => changeGroup(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              >
                {payrollGroups.map((group) => (
                  <option key={group.value} value={group.value}>
                    {group.label} ({group.payee_count} payees)
                  </option>
                ))}
              </select>
              {errors.payroll_group && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.payroll_group}</p>
              )}
            </div>
            <div>
              <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <label htmlFor="payee-search" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Payroll list ({data.payee_ids.length} selected)
                  </label>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Add or remove people from this run. The list includes active {mode === 'staff' ? 'staff' : 'guards'}{' '}
                    from other groups.
                  </p>
                </div>
                <div className="flex gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => updateVisiblePayees(true)}
                    className="text-coin-700 hover:underline dark:text-coin-300"
                  >
                    Select shown
                  </button>
                  <button
                    type="button"
                    onClick={() => updateVisiblePayees(false)}
                    className="text-coin-700 hover:underline dark:text-coin-300"
                  >
                    Clear shown
                  </button>
                </div>
              </div>
              <input
                id="payee-search"
                type="search"
                value={payeeSearch}
                onChange={(e) => setPayeeSearch(e.target.value)}
                placeholder="Search by name, department, or group"
                className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700">
                {filteredPayees.length > 0 ? (
                  filteredPayees.map((payee) => (
                    <label
                      key={payee.id}
                      className="flex cursor-pointer items-start gap-3 border-b border-gray-100 px-3 py-2 last:border-b-0 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(payee.id)}
                        onChange={() => togglePayee(payee.id)}
                        className="mt-1 rounded border-gray-300 text-coin-700 focus:ring-coin-600"
                      />
                      <span className="min-w-0 text-sm text-gray-900 dark:text-gray-100">
                        <span className="block font-medium">{payee.name}</span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400">
                          {mode === 'staff' && payee.department ? `${payee.department} · ` : ''}
                          {payrollGroups.find((group) => group.value === payee.payroll_group)?.label ?? 'Other group'}
                        </span>
                      </span>
                    </label>
                  ))
                ) : (
                  <p className="px-3 py-4 text-sm text-gray-500 dark:text-gray-400">No matching payees.</p>
                )}
              </div>
              {errors.payee_ids && <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.payee_ids}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Period Start *</label>
              <input
                type="date"
                value={data.period_start}
                onChange={(e) => setData('period_start', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.period_start && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.period_start}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Period End *</label>
              <input
                type="date"
                value={data.period_end}
                onChange={(e) => setData('period_end', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {errors.period_end && <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.period_end}</p>}
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={processing || payees.length === 0 || data.payee_ids.length === 0}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 bg-coin-600 text-white rounded-lg hover:bg-coin-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
              >
                Create Run
              </button>
            </div>
          </form>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
