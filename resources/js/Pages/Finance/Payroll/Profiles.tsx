import React, { useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Table } from '@/Components/ui/table';
import PayrollGroupTabs from '@/Components/Finance/Payroll/PayrollGroupTabs';

interface Payee {
  payee_type: 'guard' | 'user';
  payee_id: number;
  name: string;
  employee_id: string | null;
  status: string | null;
  is_inactive: boolean;
  employee_role: string | null;
  guard_type: string | null;
  position: string | null;
  site_name: string | null;
  zone_name: string | null;
  monthly_salary: string | number;
  group_base_salary: string | number;
  payroll_group: string;
  has_linked_user_profile?: boolean;
}

interface Props {
  payees: Payee[];
  filters: { view: 'active' | 'inactive' };
  mode: 'guards' | 'staff';
  counts: { active: number; inactive: number };
  payrollGroups: Record<string, string>;
  groupBaseSalaries: Record<string, number>;
  canManage: boolean;
  routePrefix: string;
  backRouteName: string;
}

const fieldClass =
  'w-full rounded-md border-gray-300 bg-white text-sm text-gray-900 shadow-sm focus:border-coin-600 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

function PayeeRow({
  payee,
  payrollGroups,
  groupBaseSalaries,
  canManage,
  routePrefix,
}: {
  payee: Payee;
  payrollGroups: Record<string, string>;
  groupBaseSalaries: Record<string, number>;
  canManage: boolean;
  routePrefix: string;
}) {
  const form = useForm({
    monthly_salary: Number(payee.monthly_salary),
    payroll_group: payee.payroll_group,
  });

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    form.put(
      safeRoute(`${routePrefix}.update`, {
        payeeType: payee.payee_type,
        payeeId: payee.payee_id,
      }),
      { preserveScroll: true },
    );
  };

  const error = Object.values(form.errors)[0];

  return (
    <tr>
      <td className="px-4 py-3">
        <div className="font-medium text-gray-900 dark:text-gray-100">{payee.name}</div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {payee.employee_id || `${payee.payee_type} #${payee.payee_id}`}
        </div>
        {payee.payee_type === 'guard' && (
          <div className="mt-1 space-y-0.5 text-xs text-gray-500 dark:text-gray-400">
            <div>{[payee.employee_role, payee.guard_type, payee.position].filter(Boolean).join(' · ') || 'Guard'}</div>
            {(payee.site_name || payee.zone_name) && (
              <div>{[payee.site_name, payee.zone_name].filter(Boolean).join(' · ')}</div>
            )}
          </div>
        )}
        {payee.has_linked_user_profile && (
          <p className="mt-2 max-w-md text-xs text-amber-700 dark:text-amber-300">
            A linked login has a separate stored pay profile, which is ignored for payroll. Review this Guard profile to
            confirm the salary and group.
          </p>
        )}
      </td>
      <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-300">{payee.payee_type}</td>
      <td className="px-4 py-3">
        {canManage ? (
          <>
            <form onSubmit={save} className="flex min-w-[34rem] items-start gap-2">
              <label className="sr-only" htmlFor={`salary-${payee.payee_type}-${payee.payee_id}`}>
                Individual monthly salary override for {payee.name}
              </label>
              <input
                id={`salary-${payee.payee_type}-${payee.payee_id}`}
                type="number"
                min="0"
                step="0.01"
                value={form.data.monthly_salary || ''}
                placeholder="0 = use paygroup default"
                onChange={(event) => form.setData('monthly_salary', Number(event.target.value))}
                className={`${fieldClass} max-w-40`}
              />
              <label className="sr-only" htmlFor={`group-${payee.payee_type}-${payee.payee_id}`}>
                Payroll group for {payee.name}
              </label>
              <select
                id={`group-${payee.payee_type}-${payee.payee_id}`}
                value={form.data.payroll_group}
                onChange={(event) => form.setData('payroll_group', event.target.value)}
                className={`${fieldClass} max-w-64`}
              >
                {Object.entries(payrollGroups).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={form.processing}
                className="shrink-0 rounded-md bg-coin-700 px-3 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {form.processing ? 'Saving…' : 'Save'}
              </button>
            </form>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Leave at 0 to use the {payrollGroups[form.data.payroll_group]} paygroup default of{' '}
              {Number(groupBaseSalaries[form.data.payroll_group] ?? payee.group_base_salary).toLocaleString('en-MW')}{' '}
              MWK.{' '}
              <button
                type="button"
                onClick={() => form.setData('monthly_salary', 0)}
                className="font-medium text-coin-700 hover:underline dark:text-coin-300"
              >
                Use group base
              </button>
            </p>
          </>
        ) : (
          <div className="text-sm text-gray-700 dark:text-gray-300">
            {Number(payee.monthly_salary) > 0
              ? `${Number(payee.monthly_salary).toLocaleString('en-MW')} MWK individual salary`
              : `Uses ${payrollGroups[payee.payroll_group]} paygroup base of ${Number(
                  groupBaseSalaries[payee.payroll_group] ?? payee.group_base_salary,
                ).toLocaleString('en-MW')} MWK`}
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {payrollGroups[payee.payroll_group]} paygroup
            </div>
          </div>
        )}
        {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
      </td>
      <td className="px-4 py-3 text-sm capitalize text-gray-600 dark:text-gray-300">{payee.status || '—'}</td>
    </tr>
  );
}

export default function PayrollProfiles({
  payees,
  payrollGroups,
  groupBaseSalaries,
  filters,
  mode,
  counts,
  canManage,
  routePrefix,
  backRouteName,
}: Props) {
  const [search, setSearch] = useState('');
  const filteredPayees = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return payees;

    return payees.filter((payee) =>
      [payee.name, payee.employee_id, payee.payee_type, payrollGroups[payee.payroll_group]]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [payees, payrollGroups, search]);

  return (
    <AuthenticatedLayout header="Payroll Salaries">
      <Head title="Payroll Salaries" />
      <PageContainer>
        <PageHeader
          title="Payroll salary assignments"
          description={
            canManage
              ? 'Set individual salary overrides and paygroup assignments. HR manages this employee pay data.'
              : 'View individual salary overrides and paygroup assignments. HR manages these settings.'
          }
          actions={
            <Link
              href={`${safeRoute(backRouteName)}?mode=${mode}`}
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {canManage ? 'Back to compensation' : 'Back to payroll'}
            </Link>
          }
        />
        <PayrollGroupTabs mode={mode} />
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Payee status views">
          {(['active', 'inactive'] as const).map((view) => (
            <button
              key={view}
              type="button"
              onClick={() =>
                router.get(
                  safeRoute(routePrefix),
                  { view, mode },
                  { preserveState: true, preserveScroll: true, replace: true },
                )
              }
              aria-pressed={filters.view === view}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filters.view === view
                  ? 'bg-coin-700 text-white'
                  : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
              }`}
            >
              {view === 'active' ? 'Active' : 'Inactive'} ({counts[view]})
            </button>
          ))}
        </div>
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
          Paygroup rate changes apply to every assigned payee without an individual override. Existing payroll runs keep
          their saved amounts.
        </p>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <label className="sr-only" htmlFor="payee-search">
            Search payees
          </label>
          <input
            id="payee-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, employee ID, or group"
            className={`${fieldClass} max-w-md`}
          />
          <span className="text-sm text-gray-500 dark:text-gray-400">
            Showing {filteredPayees.length} of {payees.length} payees
          </span>
        </div>
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
          <Table className="min-w-[760px] divide-y divide-gray-200 dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-950">
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                <th className="px-4 py-3">Payee</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Individual override / paygroup default</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredPayees.map((payee) => (
                <PayeeRow
                  key={`${payee.payee_type}-${payee.payee_id}`}
                  payee={payee}
                  payrollGroups={payrollGroups}
                  groupBaseSalaries={groupBaseSalaries}
                  canManage={canManage}
                  routePrefix={routePrefix}
                />
              ))}
              {filteredPayees.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    No matching payees.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
