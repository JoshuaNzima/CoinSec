import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import HRPageHeader from '@/Components/HR/HRPageHeader';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { LeaveType } from '@/Pages/HR/Roster/types';

type SettingsData = {
  probation_months: number | null;
  leave_type_max_days: Record<LeaveType, number | null>;
  require_leave_reason: boolean;
  dashboard_window: '7d' | '30d' | '90d';
  employee_page_size: 10 | 20 | 50;
  roster_week_start: 'sunday' | 'monday';
};

interface HRSettingsPageProps extends PageProps {
  settings: SettingsData;
}

const numberInputClass =
  'mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-coin-500 focus:outline-none focus:ring-2 focus:ring-coin-500/30 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100';

const leaveTypeOptions: Array<{ value: LeaveType; label: string }> = [
  { value: 'off_day', label: 'Off day' },
  { value: 'sick_leave', label: 'Sick leave' },
  { value: 'annual_leave', label: 'Annual leave' },
  { value: 'unpaid_leave', label: 'Unpaid leave' },
  { value: 'maternity_leave', label: 'Maternity leave' },
  { value: 'paternity_leave', label: 'Paternity leave' },
  { value: 'bereavement_leave', label: 'Bereavement leave' },
];

function FieldError({ children }: { children?: string }) {
  return children ? <p className="mt-1 text-sm text-red-600 dark:text-red-400">{children}</p> : null;
}

export default function HRSettings() {
  const { auth, flash, settings } = usePage<HRSettingsPageProps>().props;
  const { data, setData, post, processing, errors } = useForm<SettingsData>(settings);

  const save = () => post(safeRoute('hr.settings.update'), { preserveScroll: true });

  return (
    <AuthenticatedLayout header="HR Settings" user={auth?.user}>
      <Head title="HR Settings" />
      <PageContainer>
        <HRPageHeader
          title="HR Settings"
          description="Set organization-wide HR policy references and default workspace behavior."
          actions={
            <Button onClick={save} disabled={processing} className="gap-2">
              <IconMapper
                name={processing ? 'Loader2' : 'Save'}
                size={16}
                className={processing ? 'animate-spin' : ''}
              />
              {processing ? 'Saving...' : 'Save settings'}
            </Button>
          }
        />

        {flash?.success && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            {flash.success}
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="FileCheck2" size={20} className="text-coin-600" />
                Policy references
              </CardTitle>
              <CardDescription>
                Keep your organization&apos;s baseline values together. Confirm local requirements before setting
                entitlements.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <label className="block max-w-sm text-sm font-medium text-gray-700 dark:text-gray-200">
                Probation period (months)
                <input
                  type="number"
                  min="0"
                  max="24"
                  value={data.probation_months ?? ''}
                  onChange={(event) =>
                    setData('probation_months', event.target.value === '' ? null : Number(event.target.value))
                  }
                  className={numberInputClass}
                />
                <FieldError>{errors.probation_months}</FieldError>
              </label>

              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                  Maximum leave days per employee, leave type, and calendar year
                </h3>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  Leave blank for no limit. Approved dates count as calendar days; days above a configured maximum are
                  recorded as unpaid leave after HR confirms.
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {leaveTypeOptions.map(({ value, label }) => (
                    <label key={value} className="text-sm font-medium text-gray-700 dark:text-gray-200">
                      {label} (days)
                      <input
                        type="number"
                        min="0"
                        max="365"
                        value={data.leave_type_max_days[value] ?? ''}
                        onChange={(event) =>
                          setData('leave_type_max_days', {
                            ...data.leave_type_max_days,
                            [value]: event.target.value === '' ? null : Number(event.target.value),
                          })
                        }
                        className={numberInputClass}
                      />
                      <FieldError>{errors[`leave_type_max_days.${value}`]}</FieldError>
                    </label>
                  ))}
                </div>
                <FieldError>{errors.leave_type_max_days}</FieldError>
              </div>

              <label
                htmlFor="require-leave-reason"
                className="flex items-start justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950"
              >
                <span>
                  <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">
                    Require a reason when recording leave
                  </span>
                  <span className="mt-1 block text-sm text-gray-600 dark:text-gray-400">
                    New leave records cannot be submitted without a reason.
                  </span>
                  <FieldError>{errors.require_leave_reason}</FieldError>
                </span>
                <input
                  id="require-leave-reason"
                  type="checkbox"
                  checked={data.require_leave_reason}
                  onChange={(event) => setData('require_leave_reason', event.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-gray-300 text-coin-600 focus:ring-coin-500 dark:border-gray-700"
                />
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="SlidersHorizontal" size={20} className="text-coin-600" />
                Workspace defaults
              </CardTitle>
              <CardDescription>Choose how HR pages open and display information for your team.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Default reporting period
                <select
                  value={data.dashboard_window}
                  onChange={(event) =>
                    setData('dashboard_window', event.target.value as SettingsData['dashboard_window'])
                  }
                  className={numberInputClass}
                >
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="90d">Last 90 days</option>
                </select>
                <FieldError>{errors.dashboard_window}</FieldError>
              </label>

              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Employee records per page
                <select
                  value={data.employee_page_size}
                  onChange={(event) =>
                    setData('employee_page_size', Number(event.target.value) as SettingsData['employee_page_size'])
                  }
                  className={numberInputClass}
                >
                  <option value={10}>10 employees</option>
                  <option value={20}>20 employees</option>
                  <option value={50}>50 employees</option>
                </select>
                <FieldError>{errors.employee_page_size}</FieldError>
              </label>

              <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                Roster week starts on
                <select
                  value={data.roster_week_start}
                  onChange={(event) =>
                    setData('roster_week_start', event.target.value as SettingsData['roster_week_start'])
                  }
                  className={numberInputClass}
                >
                  <option value="monday">Monday</option>
                  <option value="sunday">Sunday</option>
                </select>
                <FieldError>{errors.roster_week_start}</FieldError>
              </label>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
