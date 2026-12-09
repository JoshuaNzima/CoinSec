import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { Head, Link, router } from '@inertiajs/react';
import { formatCurrencyMWK } from '@/Components/format';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import EditPayrollEntryModal from '@/Components/Finance/Payroll/EditPayrollEntryModal';
import PayrollGroupTabs from '@/Components/Finance/Payroll/PayrollGroupTabs';
import type { ManualLine } from '@/types';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Table } from '@/Components/ui/table';
import { showConfirm } from '@/Components/ui/dialog-service';

interface Entry {
  id: number;
  payee_type: 'user' | 'guard';
  payee_id: number;
  payee_name?: string | null;
  employee_id?: string | null;
  base_amount: string;
  days_worked?: number;
  holiday_days?: number;
  overtime_days?: number;
  absent_days?: number;
  daily_rate?: string | number;
  location_allocations?: Array<{
    zone_id: number | null;
    zone_name: string | null;
    client_id: number | null;
    client_name: string | null;
    site_id: number | null;
    site_name: string | null;
    days_worked: number;
    gross: number;
    deductions: number;
    net: number;
  }> | null;
  allowances?: {
    task_allowances?: unknown;
    overtime?: number;
    manual_additions?: ManualLine[];
  } | null;
  deductions?: {
    advance?: number;
    absence?: number;
    lecture_absence?: number;
    uniform_deposit?: number;
    manual_deductions?: ManualLine[];
  } | null;
  gross: string;
  net: string;
  notes?: string;
}

interface Run {
  id: number;
  payee_type?: 'guard' | 'user' | null;
  payroll_group: string;
  payroll_group_label: string;
  period_start: string;
  period_end: string;
  status: string;
  gross_total: string;
  deductions_total: string;
  net_total: string;
  entries_count: number;
  entries: {
    data: Entry[];
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
    from: number | null;
    to: number | null;
  };
}

interface LocationPayee {
  payee_type: 'user' | 'guard';
  payee_id: number;
  payee_name: string | null;
  employee_id: string | null;
  entry: Entry;
  days_worked: number;
  gross: number;
  deductions: number;
  net: number;
}

interface PayrollLocation {
  zone_id: number | null;
  zone_name: string | null;
  site_id: number | null;
  client_name: string | null;
  site_name: string | null;
  payees: LocationPayee[];
  payee_count: number;
  days_worked: number;
  gross: number;
  deductions: number;
  net: number;
}

interface Props {
  run: Run;
  locationSummary: PayrollLocation[];
  canManagePayProfiles: boolean;
  canEditPayroll: boolean;
  filters: {
    search: string;
    type: string;
  };
}

export default function PayrollShow({ run, locationSummary, canManagePayProfiles, canEditPayroll, filters }: Props) {
  const mode = run.payee_type === 'user' ? 'staff' : 'guards';
  const modeLabel = run.payee_type === 'user' ? 'Staff' : run.payee_type === 'guard' ? 'Guards' : 'Legacy combined';
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [payeeSearch, setPayeeSearch] = useState(filters.search);
  const [payeeType, setPayeeType] = useState(filters.type);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [processError, setProcessError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);

  const process = async () => {
    if (
      run.entries_count > 0 &&
      !(await showConfirm(
        'Generating payroll again will replace these entries and remove their manual adjustments. Continue?',
      ))
    ) {
      return;
    }

    router.post(
      safeRoute('finance.payroll.process', run.id),
      {},
      {
        preserveScroll: true,
        onStart: () => {
          setIsProcessing(true);
          setProcessError(null);
        },
        onError: (errors) => setProcessError(Object.values(errors).join(' ')),
        onFinish: () => setIsProcessing(false),
      },
    );
  };

  const handleSave = (
    entryId: number,
    payload: {
      overtime_amount: number;
      days_worked: number;
      holiday_days: number;
      overtime_days: number;
      absent_days: number;
      advance_amount: number;
      lecture_deduction?: number;
      uniform_deduction?: number;
      manual_additions: ManualLine[];
      manual_deductions: ManualLine[];
      notes: string;
    },
  ) => {
    router.put(safeRoute('finance.payroll.entries.update', entryId), payload, {
      preserveScroll: true,
      onStart: () => {
        setIsSaving(true);
        setSaveError(null);
      },
      onError: (errors) => setSaveError(Object.values(errors).join(' ')),
      onSuccess: () => setEditingEntry(null),
      onFinish: () => setIsSaving(false),
    });
  };

  const finalize = async () => {
    if (!(await showConfirm('Process salary and lock this payroll from further edits?'))) return;

    router.post(
      safeRoute('finance.payroll.finalize', run.id),
      {},
      {
        preserveScroll: true,
        onStart: () => {
          setIsFinalizing(true);
          setProcessError(null);
        },
        onError: (errors) => setProcessError(Object.values(errors).join(' ')),
        onFinish: () => setIsFinalizing(false),
      },
    );
  };

  const workbookFormula = run.payroll_group !== 'all';
  const hasEntryFilters = Boolean(filters.search || filters.type);
  const locationsByZone = new Map<string, { name: string; locations: PayrollLocation[] }>();
  locationSummary.forEach((location) => {
    const key = location.zone_id == null ? 'unassigned' : `zone-${location.zone_id}`;
    const group = locationsByZone.get(key) ?? {
      name: location.zone_name || 'Unassigned zone',
      locations: [],
    };
    group.locations.push(location);
    locationsByZone.set(key, group);
  });
  const zoneGroups = Array.from(locationsByZone.entries()).map(([key, group]) => ({ key, ...group }));

  const applyEntryFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const query = {
      search: payeeSearch.trim(),
      type: payeeType,
    };
    router.get(
      safeRoute('finance.payroll.show', run.id),
      Object.fromEntries(Object.entries({ ...query, mode }).filter(([, value]) => value !== '')),
      { preserveState: true, preserveScroll: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout header="Payroll Run">
      <Head title="Payroll Run" />
      <PageContainer>
        <PageHeader
          title="Payroll Run Details"
          description={`${modeLabel} payroll · ${run.period_start} – ${run.period_end} · ${run.payroll_group_label}`}
          actions={
            <div className="flex flex-wrap gap-2">
              {canManagePayProfiles && (
                <a
                  href={safeRoute('finance.payroll.export', run.id)}
                  className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Download / print PDF
                </a>
              )}
              {canEditPayroll && (
                <button
                  onClick={process}
                  disabled={isProcessing}
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isProcessing
                    ? 'Generating…'
                    : run.entries_count > 0
                      ? 'Regenerate payroll entries'
                      : 'Generate payroll entries'}
                </button>
              )}
              {run.status === 'draft' && run.entries_count > 0 && (
                <button
                  onClick={finalize}
                  disabled={isFinalizing}
                  className="inline-flex min-h-10 items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isFinalizing ? 'Processing…' : 'Process salary'}
                </button>
              )}
            </div>
          }
        />
        <PayrollGroupTabs mode={mode} />
        {run.status === 'processed' && !canEditPayroll && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            Salary processed. This payroll is locked; only a super administrator can edit it.
          </div>
        )}

        <StatGrid>
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Run status"
            value={run.status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())}
            subtitle={run.status === 'processed' ? 'Entries calculated' : 'Generate entries to calculate pay'}
            color={run.status === 'processed' ? 'green' : 'amber'}
          />
          <StatCard
            icon={<IconMapper name="TrendingUp" size={20} />}
            title="Gross total"
            value={Number(run.gross_total || 0)}
            subtitle="Before deductions"
            color="blue"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="CircleMinus" size={20} />}
            title="Total deductions"
            value={Number(run.deductions_total || 0)}
            subtitle="Including absence and advances"
            color="red"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="Wallet" size={20} />}
            title="Net total"
            value={Number(run.net_total || 0)}
            subtitle="Take-home total"
            color="green"
            isCurrency
          />
        </StatGrid>

        {processError && (
          <div
            role="alert"
            className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
          >
            {processError}
          </div>
        )}

        {(run.entries.total > 0 || hasEntryFilters) && (
          <form
            onSubmit={applyEntryFilters}
            className="mb-4 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:grid-cols-[minmax(14rem,1fr)_14rem_auto_auto] dark:border-gray-800 dark:bg-gray-900"
          >
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Search payees
              <input
                type="search"
                value={payeeSearch}
                onChange={(event) => setPayeeSearch(event.target.value)}
                placeholder="Name or employee ID"
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              />
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Payee type
              <select
                value={payeeType}
                onChange={(event) => setPayeeType(event.target.value)}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              >
                <option value="">All payees</option>
                <option value="guard">Guards</option>
                <option value="user">Staff</option>
              </select>
            </label>
            <button
              type="submit"
              className="self-end rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800"
            >
              Apply
            </button>
            <Link
              href={`${safeRoute('finance.payroll.show', run.id)}?mode=${mode}`}
              className="self-end rounded-md border border-gray-300 px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Clear
            </Link>
          </form>
        )}

        {zoneGroups.length > 0 ? (
          <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Payees by zone and client site</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Review each zone’s client sites and assigned payees. Guard pay is allocated by worked attendance days;
                pay without a resolvable attendance site is listed as unassigned.
              </p>
            </div>
            {zoneGroups.map((zone) => {
              const totals = zone.locations.reduce(
                (sum, location) => ({
                  days_worked: sum.days_worked + Number(location.days_worked || 0),
                  gross: sum.gross + Number(location.gross || 0),
                  deductions: sum.deductions + Number(location.deductions || 0),
                  net: sum.net + Number(location.net || 0),
                }),
                { days_worked: 0, gross: 0, deductions: 0, net: 0 },
              );

              return (
                <section key={zone.key} className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{zone.name}</h3>
                  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                    <Table className="min-w-[1000px]">
                      <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          {[
                            'Client site',
                            'Guard / payee',
                            'Employee ID',
                            'Days worked',
                            'Gross',
                            'Deductions',
                            'Net pay',
                            '',
                          ].map((label) => (
                            <th
                              key={label}
                              className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
                            >
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                        {zone.locations.flatMap((location) =>
                          location.payees.map((payee) => (
                            <tr key={`${location.site_id ?? 'unassigned'}-${payee.payee_type}-${payee.payee_id}`}>
                              <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                                <span className="block font-medium">{location.site_name || 'Unassigned site'}</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-400">
                                  {location.client_name || 'Unassigned client'}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                                {payee.payee_name || `${payee.payee_type} #${payee.payee_id}`}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                                {payee.employee_id || `${payee.payee_type} #${payee.payee_id}`}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                                {Number(payee.days_worked || 0).toLocaleString()}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                                {formatCurrencyMWK(Number(payee.gross || 0))}
                              </td>
                              <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                                {formatCurrencyMWK(Number(payee.deductions || 0))}
                              </td>
                              <td className="px-3 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                                {formatCurrencyMWK(Number(payee.net || 0))}
                              </td>
                              <td className="px-3 py-2 text-right text-sm">
                                {canEditPayroll && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSaveError(null);
                                      setEditingEntry(payee.entry);
                                    }}
                                    className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                                  >
                                    Edit
                                  </button>
                                )}
                              </td>
                            </tr>
                          )),
                        )}
                      </tbody>
                      <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100" colSpan={3}>
                            Zone total
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                            {totals.days_worked.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(totals.gross)}
                          </td>
                          <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                            {formatCurrencyMWK(totals.deductions)}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(totals.net)}
                          </td>
                        </tr>
                      </tfoot>
                    </Table>
                  </div>
                </section>
              );
            })}
          </section>
        ) : (
          <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
            <p className="font-medium text-gray-900 dark:text-gray-100">
              {hasEntryFilters ? 'No matching payees' : 'No payroll entries yet'}
            </p>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {hasEntryFilters
                ? 'Try changing or clearing the search and payee type filter.'
                : 'Generate payroll entries to review each payee’s amounts and adjustments.'}
            </p>
          </div>
        )}

        {editingEntry && canEditPayroll && (
          <EditPayrollEntryModal
            entry={editingEntry}
            workbookFormula={workbookFormula}
            onClose={() => {
              setSaveError(null);
              setEditingEntry(null);
            }}
            onSave={(payload) => handleSave(editingEntry.id, payload)}
            error={saveError}
            isSaving={isSaving}
          />
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
