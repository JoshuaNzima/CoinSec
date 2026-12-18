import React from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import HRPageHeader from '@/Components/HR/HRPageHeader';
import { formatCurrencyMWK } from '@/Components/format';


interface SalaryBand {
  id: number;
  code: string;
  title: string;
  min_amount: string;
  mid_amount: string;
  max_amount: string;
  currency: string;
  active: boolean;
}

interface CompensationChange {
  id: number;
  change_type: 'adjustment' | 'band_change';
  amount: string | null;
  currency: string;
  effective_date: string | null;
  status: 'pending' | 'approved' | 'declined';
  reason: string | null;
  band: Pick<SalaryBand, 'id' | 'code' | 'title'> | null;
  guard: { id: number; name: string; employee_id: string | null } | null;
}

interface CompensationGuard {
  id: number;
  name: string;
  employee_id: string | null;
}

interface CompensationPageProps extends PageProps {
  bands: {
    data: SalaryBand[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
  };
  availableBands: Pick<SalaryBand, 'id' | 'code' | 'title' | 'min_amount' | 'mid_amount' | 'max_amount'>[];
  changes: {
    data: CompensationChange[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
  };
  guards: CompensationGuard[];
  filters: { q: string; active: string | null; perPage: number };
  payrollGroups: Record<string, PayrollGroup>;
  promotionRoles: Record<string, string>;
  canManagePayroll: boolean;
}

interface PayrollGroup {
  label: string;
  base_salary: number;
  off_days_per_week: number | null;
  is_position: boolean;
  hierarchy: string | null;
  level: number | null;
  access_role: string | null;
}

interface PayrollGroupFormItem extends PayrollGroup {
  key: string | null;
}

interface CompensationFilters {
  q: string;
  active: string;
  perPage: number;
}

interface SalaryBandFormData {
  title: string;
  min_amount: string;
  mid_amount: string;
  max_amount: string;
  currency: string;
  active: boolean;
}

interface CompensationChangeFormData {
  guard_id: string;
  hr_salary_band_id: string;
  amount: string;
  currency: string;
  change_type: 'adjustment' | 'band_change';
  effective_date: string;
  reason: string;
}

function formatCompensationAmount(amount: string | number | null, currency: string): string {
  if (amount === null) return '-';
  if (currency === 'MWK') return formatCurrencyMWK(amount);

  return `${currency} ${Number(amount).toLocaleString('en-MW', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompensationDate(date: string | null): string {
  if (!date) return '-';

  return new Intl.DateTimeFormat('en-MW', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
}

export default function HRCompensation() {
  const { auth, bands, availableBands, changes, guards, filters, payrollGroups, promotionRoles, canManagePayroll } =
    usePage<CompensationPageProps>().props;
  const [openBand, setOpenBand] = React.useState(false);
  const [editingBand, setEditingBand] = React.useState<SalaryBand | null>(null);
  const [openRequest, setOpenRequest] = React.useState(false);
  const payrollGroupsForm = useForm<{ groups: PayrollGroupFormItem[] }>({
    groups: Object.entries(payrollGroups).map(([key, group]) => ({ key, ...group })),
  });

  const [flt, setFlt] = React.useState<CompensationFilters>({
    q: filters.q,
    active: filters.active ?? '',
    perPage: filters.perPage || 15,
  });
  React.useEffect(() => {
    setFlt({ q: filters.q, active: filters.active ?? '', perPage: filters.perPage || 15 });
  }, [filters]);

  const applyFilters = () =>
    router.get(
      safeRoute('hr.compensation.index'),
      { ...flt },
      { preserveState: true, replace: true, preserveScroll: true },
    );
  const resetFilters = () => {
    const base = { q: '', active: '', perPage: 15 };
    setFlt(base);
    router.get(safeRoute('hr.compensation.index'), base, { preserveState: true, replace: true, preserveScroll: true });
  };

  const approve = (change: CompensationChange) =>
    router.post(safeRoute('hr.compensation.changes.approve', { change: change.id }), {}, { preserveScroll: true });
  const decline = (change: CompensationChange) =>
    router.post(safeRoute('hr.compensation.changes.decline', { change: change.id }), {}, { preserveScroll: true });

  return (
    <AuthenticatedLayout header="HR - Compensation" user={auth?.user}>
      <Head title="Compensation" />
      <PageContainer>
        <HRPageHeader
          title="Compensation"
          description="Manage salary bands and compensation change approvals."
          actions={
            <>
              <Button
                onClick={() => {
                  setEditingBand(null);
                  setOpenBand(true);
                }}
              >
                <IconMapper name="FilePlus" size={16} className="mr-1" /> New Band
              </Button>
              <Button variant="outline" onClick={() => setOpenRequest(true)}>
                <IconMapper name="PlusCircle" size={16} className="mr-1" /> Request Change
              </Button>
              {canManagePayroll && (
                <Link
                  href={safeRoute('hr.payroll.profiles')}
                  className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Manage employee salaries
                </Link>
              )}
            </>
          }
        />

      <div className="space-y-6">
        <p className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
          HR owns payroll group rates, employee salary overrides, and guard position hierarchies. Higher hierarchy
          levels represent more senior positions; separate hierarchy names allow parallel career tracks.
        </p>
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Approving a band change records the decision but does not automatically change payroll. After approval, open
          Manage employee salaries and manually set the guard&apos;s individual monthly salary within the selected
          band&apos;s range. This affects future payroll runs only.
        </p>
        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Pay groups and position hierarchy</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Set the default monthly salary and weekly off days for each pay group. A selected off-day count
              overrides the role-based payroll day default when entries are generated; leave it unset to keep the
              current role rules. Existing entries are not recalculated automatically. Mark guard positions and give
              each one a hierarchy and level.
            </p>
          </div>
          {canManagePayroll ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                payrollGroupsForm.post(safeRoute('hr.compensation.payroll-groups'), { preserveScroll: true });
              }}
              className="space-y-4"
            >
              <div className="grid gap-4 lg:grid-cols-2">
                {payrollGroupsForm.data.groups.map((group, index) => {
                  const rowErrors = Object.entries(payrollGroupsForm.errors)
                    .filter(([key]) => key.startsWith(`groups.${index}.`))
                    .map(([, message]) => message);

                  return (
                    <Card key={group.key ?? `new-${index}`} className="p-4 sm:p-5 dark:border-gray-700 dark:bg-gray-900/50">
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                            {group.label || 'New pay group'}
                          </h3>
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {group.is_position ? 'Position and pay group' : 'Pay group'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            payrollGroupsForm.setData(
                              'groups',
                              payrollGroupsForm.data.groups.filter((_, groupIndex) => groupIndex !== index),
                            )
                          }
                          disabled={payrollGroupsForm.data.groups.length <= 1}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Pay group name
                          <input
                            type="text"
                            required
                            maxLength={120}
                            value={group.label}
                            onChange={(event) => {
                              const groups = [...payrollGroupsForm.data.groups];
                              groups[index] = { ...group, label: event.target.value };
                              payrollGroupsForm.setData('groups', groups);
                            }}
                            className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </label>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Monthly base salary (MWK)
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            value={group.base_salary}
                            onChange={(event) => {
                              const groups = [...payrollGroupsForm.data.groups];
                              groups[index] = { ...group, base_salary: Number(event.target.value) };
                              payrollGroupsForm.setData('groups', groups);
                            }}
                            className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                          />
                        </label>
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Off days per week
                          <select
                            value={group.off_days_per_week ?? ''}
                            onChange={(event) => {
                              const groups = [...payrollGroupsForm.data.groups];
                              groups[index] = {
                                ...group,
                                off_days_per_week: event.target.value === '' ? null : Number(event.target.value),
                              };
                              payrollGroupsForm.setData('groups', groups);
                            }}
                            className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                          >
                            <option value="">Use current role-based default</option>
                            {Array.from({ length: 7 }, (_, offDays) => (
                              <option key={offDays} value={offDays}>
                                {offDays} {offDays === 1 ? 'day' : 'days'} off
                              </option>
                            ))}
                          </select>
                          <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">
                            Monthly workdays use the 52-week annual average, rounded to a whole day (1 off day = 26;
                            2 off days = 22). Guard workday counts still come from attendance.
                          </span>
                        </label>
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={group.is_position}
                            onChange={(event) => {
                              const groups = [...payrollGroupsForm.data.groups];
                              groups[index] = { ...group, is_position: event.target.checked };
                              payrollGroupsForm.setData('groups', groups);
                            }}
                            className="rounded border-gray-300 text-coin-700 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900"
                          />
                          Also use as a guard position
                        </label>
                        {group.is_position && (
                          <>
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Hierarchy / career track
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={group.hierarchy ?? ''}
                                onChange={(event) => {
                                  const groups = [...payrollGroupsForm.data.groups];
                                  groups[index] = { ...group, hierarchy: event.target.value };
                                  payrollGroupsForm.setData('groups', groups);
                                }}
                                placeholder="e.g. Field Operations"
                                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                              />
                            </label>
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Level (higher is more senior)
                              <input
                                type="number"
                                min="1"
                                max="100"
                                required
                                value={group.level ?? 1}
                                onChange={(event) => {
                                  const groups = [...payrollGroupsForm.data.groups];
                                  groups[index] = { ...group, level: Number(event.target.value) };
                                  payrollGroupsForm.setData('groups', groups);
                                }}
                                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                              />
                            </label>
                            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 sm:col-span-2">
                              App access role (optional)
                              <select
                                value={group.access_role ?? ''}
                                onChange={(event) => {
                                  const groups = [...payrollGroupsForm.data.groups];
                                  groups[index] = { ...group, access_role: event.target.value || null };
                                  payrollGroupsForm.setData('groups', groups);
                                }}
                                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                              >
                                <option value="">No app access role</option>
                                {Object.entries(promotionRoles).map(([role, label]) => (
                                  <option key={role} value={role}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                              <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">
                                Assigning this position will provision or update an app account with this role.
                                Leave it blank for a position without app access.
                              </span>
                            </label>
                          </>
                        )}
                      </div>
                      {rowErrors.length > 0 && (
                        <p className="mt-3 text-xs text-red-600 dark:text-red-400">{rowErrors.join(' ')}</p>
                      )}
                    </Card>
                  );
                })}
              </div>
              {payrollGroupsForm.errors.groups && (
                <p className="text-sm text-red-600 dark:text-red-400">{payrollGroupsForm.errors.groups}</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    payrollGroupsForm.setData('groups', [
                      ...payrollGroupsForm.data.groups,
                      {
                        key: null,
                        label: '',
                        base_salary: 0,
                        off_days_per_week: null,
                        is_position: false,
                        hierarchy: null,
                        level: null,
                        access_role: null,
                      },
                    ])
                  }
                >
                  Add pay group
                </Button>
                <Button type="submit" disabled={payrollGroupsForm.processing}>
                  {payrollGroupsForm.processing ? 'Saving…' : 'Save pay groups and hierarchy'}
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              You can view compensation data, but only HR managers can change pay groups and position hierarchies.
            </p>
          )}
        </Card>
        {/* Filter Card */}
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <div className="relative">
                <IconMapper
                  name="Search"
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  placeholder="Search code/title..."
                  value={flt.q}
                  onChange={(e) => setFlt((s) => ({ ...s, q: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  className="w-full border rounded-md pl-9 pr-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
                />
              </div>
            </div>
            <select
              value={flt.active}
              onChange={(e) => setFlt((s) => ({ ...s, active: e.target.value }))}
              className="w-full border rounded-md px-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
            >
              <option value="">All</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
            <select
              value={flt.perPage}
              onChange={(e) => setFlt((s) => ({ ...s, perPage: Number(e.target.value) }))}
              className="w-full border rounded-md px-3 py-2 dark:bg-gray-900 dark:border-gray-600 dark:text-gray-100 text-sm"
            >
              {[10, 15, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}/page
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button onClick={applyFilters} className="flex-1">
                Apply
              </Button>
              <Button onClick={resetFilters} variant="ghost">
                Reset
              </Button>
            </div>
          </div>
        </Card>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Salary Bands Column */}
          <Card className="lg:col-span-2 p-4 dark:bg-gray-800 dark:border-gray-700">
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-3">Salary Bands</div>
            {bands.data.some((band) => band.currency !== 'MWK') && (
              <p className="mb-3 rounded-md bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                Legacy bands in other currencies remain visible but cannot be edited here. Their amounts are not
                automatically converted.
              </p>
            )}
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {(!bands || (bands.data || []).length === 0) && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-6">No bands found.</div>
              )}
              {bands.data.map((b) => (
                <div key={b.id} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {b.title} <span className="text-xs text-gray-500 dark:text-gray-400">({b.code})</span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {formatCompensationAmount(b.min_amount, b.currency)} –{' '}
                        {formatCompensationAmount(b.mid_amount, b.currency)} –{' '}
                        {formatCompensationAmount(b.max_amount, b.currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${b.active ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'}`}
                      >
                        {b.active ? 'Active' : 'Inactive'}
                      </span>
                      {b.currency === 'MWK' && (
                        <button
                          onClick={() => {
                            setEditingBand(b);
                            setOpenBand(true);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-xs"
                        >
                          <IconMapper name="Pencil" className="w-3 h-3" /> Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {bands && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Page {bands.current_page} of {bands.last_page}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!bands.prev_page_url}
                    onClick={() => {
                      if (bands.prev_page_url) {
                        router.visit(bands.prev_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Prev
                  </button>
                  <button
                    disabled={!bands.next_page_url}
                    onClick={() => {
                      if (bands.next_page_url) {
                        router.visit(bands.next_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </Card>

          {/* Change Requests Column */}
          <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
            <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 flex items-center justify-between">
              <span>Change Requests</span>
              <a
                href={safeRoute('hr.compensation.changes.export')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 text-xs"
              >
                <IconMapper name="Download" className="w-3 h-3" /> Export CSV
              </a>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-800">
              {(!changes || (changes.data || []).length === 0) && (
                <div className="text-sm text-gray-500 dark:text-gray-400 py-6">No requests.</div>
              )}
              {changes.data.map((c) => (
                <div key={c.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {c.guard?.name || 'Guard'} {c.guard?.employee_id ? `(${c.guard.employee_id})` : ''}
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        {c.change_type === 'band_change'
                          ? `Band → ${c.band?.title || c.band?.code || '-'}`
                          : `Adj → ${formatCompensationAmount(c.amount, c.currency)}`}{' '}
                        · Effective: {formatCompensationDate(c.effective_date)}
                      </div>
                      {c.reason && <div className="text-xs text-gray-700 dark:text-gray-300 mt-1">{c.reason}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${c.status === 'pending' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100' : c.status === 'approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-100'}`}
                      >
                        {c.status}
                      </span>
                      {c.status === 'pending' && (
                        <>
                          <button
                            onClick={() => approve(c)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                          >
                            <IconMapper name="Check" className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => decline(c)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs"
                          >
                            <IconMapper name="X" className="w-3 h-3" /> Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {changes && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Page {changes.current_page} of {changes.last_page}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!changes.prev_page_url}
                    onClick={() => {
                      if (changes.prev_page_url) {
                        router.visit(changes.prev_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Prev
                  </button>
                  <button
                    disabled={!changes.next_page_url}
                    onClick={() => {
                      if (changes.next_page_url) {
                        router.visit(changes.next_page_url, {
                          preserveState: true,
                          replace: true,
                          preserveScroll: true,
                        });
                      }
                    }}
                    className="px-3 py-1.5 text-sm rounded bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>

        <BandModal open={openBand} onClose={() => setOpenBand(false)} band={editingBand} />
        <RequestChangeModal
          open={openRequest}
          onClose={() => setOpenRequest(false)}
          guards={guards}
          bands={availableBands}
        />
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function BandModal({ open, onClose, band }: { open: boolean; onClose: () => void; band: SalaryBand | null }) {
  const isEdit = !!band;
  const form = useForm<SalaryBandFormData>({
    title: band?.title || '',
    min_amount: band?.min_amount || '',
    mid_amount: band?.mid_amount || '',
    max_amount: band?.max_amount || '',
    currency: 'MWK',
    active: band?.active ?? true,
  });
  const setFormData = form.setData;
  React.useEffect(() => {
    setFormData({
      title: band?.title || '',
      min_amount: band?.min_amount || '',
      mid_amount: band?.mid_amount || '',
      max_amount: band?.max_amount || '',
      currency: 'MWK',
      active: band?.active ?? true,
    });
  }, [band, setFormData]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      form.put(safeRoute('hr.compensation.bands.update', { band: band.id }), {
        onSuccess: onClose,
        preserveScroll: true,
      });
    } else {
      form.post(safeRoute('hr.compensation.bands.store'), { onSuccess: onClose, preserveScroll: true });
    }
  };
  return (
    <Modal show={open} onClose={onClose} maxWidth="lg">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{isEdit ? 'Edit Band' : 'New Band'}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Code</label>
              <input
                readOnly
                className="w-full border rounded-md bg-gray-100 p-2 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                value={band?.code ?? 'Generated automatically when saved'}
              />
              {!isEdit && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  A unique band code is assigned when this band is created.
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium">Title</label>
              <input
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.title}
                onChange={(e) => form.setData('title', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium">Min</label>
              <input
                type="number"
                step="0.01"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.min_amount}
                onChange={(e) => form.setData('min_amount', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Mid</label>
              <input
                type="number"
                step="0.01"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.mid_amount}
                onChange={(e) => form.setData('mid_amount', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium">Max</label>
              <input
                type="number"
                step="0.01"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.max_amount}
                onChange={(e) => form.setData('max_amount', e.target.value)}
              />
            </div>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">All salary bands are recorded in MWK.</p>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!form.data.active}
                onChange={(e) => form.setData('active', e.target.checked)}
              />
              <span>Active</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={form.processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {form.processing ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function RequestChangeModal({
  open,
  onClose,
  guards,
  bands,
}: {
  open: boolean;
  onClose: () => void;
  guards: CompensationGuard[];
  bands: CompensationPageProps['availableBands'];
}) {
  const form = useForm<CompensationChangeFormData>({
    guard_id: '',
    hr_salary_band_id: '',
    amount: '',
    currency: 'MWK',
    change_type: 'adjustment',
    effective_date: '',
    reason: '',
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    form.post(safeRoute('hr.compensation.changes.request'), { onSuccess: onClose, preserveScroll: true });
  };
  return (
    <Modal show={open} onClose={onClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900 dark:border-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Request Compensation Change</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
          <div>
            <label className="block text-sm font-medium">Guard</label>
            <select
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.guard_id}
              onChange={(e) => form.setData('guard_id', e.target.value)}
            >
              <option value="">Select guard…</option>
              {guards.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.employee_id ? ` (${g.employee_id})` : ''}
                </option>
              ))}
            </select>
            {form.errors.guard_id && <p className="text-xs text-red-600 mt-1">{form.errors.guard_id}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium">Change Type</label>
              <select
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.change_type}
                onChange={(e) =>
                  form.setData({
                    ...form.data,
                    change_type: e.target.value as CompensationChangeFormData['change_type'],
                    hr_salary_band_id: '',
                    amount: '',
                  })
                }
              >
                <option value="adjustment">Adjustment</option>
                <option value="band_change">Band Change</option>
              </select>
            </div>
            <div>
              {form.data.change_type === 'band_change' && (
                <>
                  <label className="block text-sm font-medium">Salary band</label>
                  <select
                    className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                    value={form.data.hr_salary_band_id}
                    onChange={(e) => form.setData('hr_salary_band_id', e.target.value)}
                    disabled={bands.length === 0}
                  >
                    <option value="">Select an active MWK band…</option>
                    {bands.map((band) => (
                      <option key={band.id} value={band.id}>
                        {band.title} ({band.code}) — {formatCurrencyMWK(band.min_amount)} –{' '}
                        {formatCurrencyMWK(band.max_amount)}
                      </option>
                    ))}
                  </select>
                  {form.errors.hr_salary_band_id && (
                    <p className="text-xs text-red-600 mt-1">{form.errors.hr_salary_band_id}</p>
                  )}
                  {bands.length === 0 && (
                    <p className="text-xs text-gray-500 mt-1">Create an active MWK salary band first.</p>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {form.data.change_type === 'adjustment' && (
              <div>
                <label className="block text-sm font-medium">Adjustment amount (MWK)</label>
                <input
                  type="number"
                  step="0.01"
                  className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                  value={form.data.amount}
                  onChange={(e) => form.setData('amount', e.target.value)}
                />
              </div>
            )}
            <div className="self-end pb-2 text-sm text-gray-600 dark:text-gray-400">Currency: MWK</div>
            <div>
              <label className="block text-sm font-medium">Effective Date</label>
              <input
                type="date"
                className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
                value={form.data.effective_date}
                onChange={(e) => form.setData('effective_date', e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium">Reason</label>
            <textarea
              rows={3}
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.reason}
              onChange={(e) => form.setData('reason', e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              disabled={form.processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.processing}
              className="px-4 py-2 text-sm rounded-md bg-slate-700 text-white hover:bg-slate-800"
            >
              {form.processing ? 'Saving…' : 'Request'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
