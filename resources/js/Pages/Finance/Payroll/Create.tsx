import { safeRoute } from '@/utils/route';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import PayrollGroupTabs from '@/Components/Finance/Payroll/PayrollGroupTabs';

interface PayrollGroupOption {
  value: string;
  label: string;
  payee_count: number;
}

interface Props {
  payrollGroups: PayrollGroupOption[];
  mode: 'guards' | 'staff';
}

export default function PayrollCreate({ payrollGroups, mode }: Props) {
  const defaultGroup = payrollGroups.find((group) => group.payee_count > 0) ?? payrollGroups[0];
  const { data, setData, post, processing, errors } = useForm({
    period_start: '',
    period_end: '',
    payroll_group: defaultGroup?.value ?? '',
    payee_type: mode === 'staff' ? 'user' : 'guard',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('finance.payroll.store'));
  };
  const selectedGroup = payrollGroups.find((group) => group.value === data.payroll_group);

  return (
    <AuthenticatedLayout header="New Payroll Run">
      <Head title="New Payroll Run" />
      <PageContainer>
        <PageHeader title="Create payroll run" description="Choose a payee group and the period to process." />
        <PayrollGroupTabs mode={mode} />
        <div className="max-w-3xl w-full">
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
            HR controls payroll group membership. This run will include all active payees assigned to the selected
            group; contact HR to change who is included or their group.
          </div>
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
                onChange={(e) => setData('payroll_group', e.target.value)}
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
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <div className="text-sm font-medium text-gray-800 dark:text-gray-100">HR-managed payroll list</div>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {selectedGroup?.payee_count ?? 0} eligible {selectedGroup?.payee_count === 1 ? 'payee' : 'payees'} are
                assigned to this group. HR can update group assignments from{' '}
                <strong>Compensation → Manage employee salaries</strong>.
              </p>
              {errors.payroll_group && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-300">{errors.payroll_group}</p>
              )}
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
                disabled={processing || (selectedGroup?.payee_count ?? 0) === 0}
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
