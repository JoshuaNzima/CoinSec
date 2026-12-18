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
    paye?: number;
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
    paye?: number;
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
  approval_status?: string | null;
  payment_status?: string;
  paid_at?: string | null;
  payment_reference?: string | null;
  paid_by?: { name: string } | null;
  payslips_queued_count?: number;
  payslips_queue_failures?: number;
  approval_history?: Array<{
    id: number;
    stage: string;
    action: string;
    actor_name: string;
    actor_role: string;
    note?: string | null;
    created_at: string | null;
  }>;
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
  additions: number;
  addition_breakdown: Array<{ label: string; amount: number }>;
  deductions: number;
  deduction_breakdown: Array<{ label: string; amount: number }>;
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
  additions: number;
  deductions: number;
  net: number;
}

interface PayrollDepartment {
  department_name: string | null;
  payees: LocationPayee[];
  payee_count: number;
  days_worked: number;
  gross: number;
  additions: number;
  deductions: number;
  net: number;
}

function PayItemBreakdown({ items, total }: { items: Array<{ label: string; amount: number }>; total: number }) {
  if (items.length === 0) {
    return <span className="text-gray-500 dark:text-gray-400">—</span>;
  }

  return (
    <div className="min-w-36 space-y-0.5 text-xs">
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="flex justify-between gap-3">
          <span>{item.label}</span>
          <span className="whitespace-nowrap">{formatCurrencyMWK(Number(item.amount || 0))}</span>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-gray-200 pt-0.5 font-semibold dark:border-gray-700">
        <span>Total</span>
        <span className="whitespace-nowrap">{formatCurrencyMWK(Number(total || 0))}</span>
      </div>
    </div>
  );
}

interface Props {
  run: Run;
  locationSummary: PayrollLocation[];
  departmentSummary: PayrollDepartment[];
  canManagePayProfiles: boolean;
  canEditPayroll: boolean;
  canFinanceSign: boolean;
  canReviewHr: boolean;
  canReviewAdmin: boolean;
  canMarkPaid: boolean;
  canDownloadPayslips: boolean;
  routePrefix: string;
  filters: {
    search: string;
    type: string;
  };
}

export default function PayrollShow({
  run,
  locationSummary,
  departmentSummary,
  canManagePayProfiles,
  canEditPayroll,
  canFinanceSign,
  canReviewHr,
  canReviewAdmin,
  canMarkPaid,
  canDownloadPayslips,
  routePrefix,
  filters,
}: Props) {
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
  const [reviewNote, setReviewNote] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [isSubmittingWorkflow, setIsSubmittingWorkflow] = useState(false);
  const isWorkflowRun = run.approval_status != null;
  const isHrApprovalRoute = routePrefix === 'hr.payroll.approvals';
  const runPageRoute = `${routePrefix}.show`;
  const bulkPayslipsRoute = `${routePrefix}.payslips`;
  const singlePayslipRoute = `${routePrefix}.entries.payslip`;

  const signFinance = async () => {
    if (!(await showConfirm('Sign this payroll and send it to HR for verification?'))) return;
    router.post(
      safeRoute('finance.payroll.sign-finance', run.id),
      {},
      {
        preserveScroll: true,
        onStart: () => {
          setIsSubmittingWorkflow(true);
          setWorkflowError(null);
        },
        onError: (errors) => setWorkflowError(Object.values(errors).join(' ')),
        onFinish: () => setIsSubmittingWorkflow(false),
      },
    );
  };

  const submitReview = (action: 'sign' | 'return') => {
    if (action === 'return' && reviewNote.trim().length < 5) {
      setWorkflowError('Enter a return reason of at least 5 characters.');
      return;
    }

    const routeName = canReviewHr ? 'hr.payroll.approvals.hr-review' : 'hr.payroll.approvals.admin-review';
    router.post(
      safeRoute(routeName, run.id),
      { action, note: reviewNote.trim() || undefined },
      {
        preserveScroll: true,
        onStart: () => {
          setIsSubmittingWorkflow(true);
          setWorkflowError(null);
        },
        onError: (errors) => setWorkflowError(Object.values(errors).join(' ')),
        onFinish: () => setIsSubmittingWorkflow(false),
      },
    );
  };

  const markPaid = () => {
    const routeName = isHrApprovalRoute ? 'hr.payroll.approvals.mark-paid' : 'finance.payroll.mark-paid';
    router.post(
      safeRoute(routeName, run.id),
      { payment_reference: paymentReference.trim() || undefined },
      {
        preserveScroll: true,
        onStart: () => {
          setIsSubmittingWorkflow(true);
          setWorkflowError(null);
        },
        onError: (errors) => setWorkflowError(Object.values(errors).join(' ')),
        onFinish: () => setIsSubmittingWorkflow(false),
      },
    );
  };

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
  const emptyPayrollState = (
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
  );

  const applyEntryFilters = (event: React.FormEvent) => {
    event.preventDefault();
    const query = {
      search: payeeSearch.trim(),
      type: payeeType,
    };
    router.get(
      safeRoute(runPageRoute, run.id),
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
              {canDownloadPayslips && (
                <a
                  href={safeRoute(bulkPayslipsRoute, run.id)}
                  className="inline-flex min-h-10 items-center justify-center rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Download / print all payslips
                </a>
              )}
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
              {run.status === 'draft' && run.entries_count > 0 && !isWorkflowRun && (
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
        {!isHrApprovalRoute && <PayrollGroupTabs mode={mode} />}
        {run.status === 'processed' && !canEditPayroll && !isWorkflowRun && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
            Salary processed. This payroll is locked; only a super administrator can edit it.
          </div>
        )}
        {isWorkflowRun && (
          <section className="mb-5 space-y-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">Approval and payment</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Approval status: {(run.approval_status ?? 'draft').replaceAll('_', ' ')}
                  {run.approval_status === 'approved' && ` · Payment status: ${run.payment_status ?? 'unpaid'}`}
                </p>
                {run.paid_at && (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    Marked paid by {run.paid_by?.name ?? 'an authorised user'} on {run.paid_at}
                    {run.payment_reference ? ` · Reference: ${run.payment_reference}` : ''}
                  </p>
                )}
              </div>
              {canMarkPaid && (
                <div className="flex w-full flex-col gap-2 sm:max-w-sm">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Payment reference (optional)
                    <input
                      value={paymentReference}
                      onChange={(event) => setPaymentReference(event.target.value)}
                      maxLength={120}
                      className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={markPaid}
                    disabled={isSubmittingWorkflow}
                    className="inline-flex min-h-10 items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    Mark payroll paid
                  </button>
                </div>
              )}
            </div>
            {(canFinanceSign || canReviewHr || canReviewAdmin) && (
              <div className="space-y-3 border-t border-gray-200 pt-4 dark:border-gray-800">
                {(canReviewHr || canReviewAdmin) && (
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Review note
                    <textarea
                      value={reviewNote}
                      onChange={(event) => setReviewNote(event.target.value)}
                      rows={3}
                      maxLength={2000}
                      placeholder="Required when returning payroll to Finance."
                      className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    />
                  </label>
                )}
                <div className="flex flex-wrap gap-2">
                  {canFinanceSign && (
                    <button
                      type="button"
                      onClick={signFinance}
                      disabled={isSubmittingWorkflow}
                      className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:opacity-60"
                    >
                      Finance sign and send to HR
                    </button>
                  )}
                  {canReviewHr && (
                    <>
                      <button
                        type="button"
                        onClick={() => submitReview('sign')}
                        disabled={isSubmittingWorkflow}
                        className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:opacity-60"
                      >
                        HR verify and send to Admin
                      </button>
                      <button
                        type="button"
                        onClick={() => submitReview('return')}
                        disabled={isSubmittingWorkflow}
                        className="inline-flex min-h-10 items-center justify-center rounded-md border border-amber-500 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-60 dark:text-amber-200 dark:hover:bg-amber-950/30"
                      >
                        Return to Finance
                      </button>
                    </>
                  )}
                  {canReviewAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => submitReview('sign')}
                        disabled={isSubmittingWorkflow}
                        className="inline-flex min-h-10 items-center justify-center rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                      >
                        Admin approve and process
                      </button>
                      <button
                        type="button"
                        onClick={() => submitReview('return')}
                        disabled={isSubmittingWorkflow}
                        className="inline-flex min-h-10 items-center justify-center rounded-md border border-amber-500 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-60 dark:text-amber-200 dark:hover:bg-amber-950/30"
                      >
                        Return to Finance
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
            {workflowError && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                {workflowError}
              </p>
            )}
            {run.approval_status === 'approved' && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {run.payslips_queued_count ?? 0} payslip email(s) queued.
                {(run.payslips_queue_failures ?? 0) > 0 &&
                  ` ${run.payslips_queue_failures} email(s) could not be queued; see application logs.`}
              </p>
            )}
            {(run.approval_history?.length ?? 0) > 0 && (
              <ol className="space-y-2 border-t border-gray-200 pt-4 dark:border-gray-800">
                {run.approval_history?.map((approval) => (
                  <li key={approval.id} className="text-sm text-gray-700 dark:text-gray-300">
                    <span className="font-medium text-gray-900 dark:text-gray-100">
                      {approval.actor_name} ({approval.actor_role})
                    </span>
                    {' · '}
                    {approval.action.replaceAll('_', ' ')}
                    {approval.created_at ? ` · ${approval.created_at}` : ''}
                    {approval.note ? <p className="mt-1 text-gray-600 dark:text-gray-400">{approval.note}</p> : null}
                  </li>
                ))}
              </ol>
            )}
          </section>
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
              href={`${safeRoute(runPageRoute, run.id)}?mode=${mode}`}
              className="self-end rounded-md border border-gray-300 px-4 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Clear
            </Link>
          </form>
        )}

        {mode === 'staff' ? (
          departmentSummary.length > 0 ? (
            <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">Staff payees by department</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Staff are grouped by their department. Assign a department in payroll salary assignments; unassigned
                  staff appear separately. Post-PAYE additions and deduction line items are shown separately from gross.
                </p>
              </div>
              {departmentSummary.map((department, index) => (
                <section key={`${department.department_name ?? 'unassigned'}-${index}`} className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    Department: {department.department_name || 'Unassigned department'}
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                    <Table className="min-w-[1150px]">
                      <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          {['Staff member', 'Days worked', 'Gross', 'Post-PAYE additions', 'Deductions', 'Net pay', ''].map(
                            (label) => (
                              <th
                                key={label}
                                className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
                              >
                                {label}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                        {department.payees.map((payee) => (
                          <tr key={`${payee.payee_type}-${payee.payee_id}`}>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                              {payee.payee_name || 'Unknown payee'}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                              {Number(payee.days_worked || 0).toLocaleString()}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                              {formatCurrencyMWK(Number(payee.gross || 0))}
                            </td>
                            <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                              <PayItemBreakdown items={payee.addition_breakdown} total={payee.additions} />
                            </td>
                            <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                              <PayItemBreakdown items={payee.deduction_breakdown} total={payee.deductions} />
                            </td>
                            <td className="px-3 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                              {formatCurrencyMWK(Number(payee.net || 0))}
                            </td>
                            <td className="px-3 py-2 text-right text-sm">
                              <div className="flex justify-end gap-3">
                                {canDownloadPayslips && (
                                  <a
                                    href={safeRoute(singlePayslipRoute, {
                                      payroll: run.id,
                                      entry: payee.entry.id,
                                    })}
                                    className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                                  >
                                    Payslip
                                  </a>
                                )}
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
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">Department total</td>
                          <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                            {department.days_worked.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(department.gross)}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                            {formatCurrencyMWK(department.additions)}
                          </td>
                          <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                            {formatCurrencyMWK(department.deductions)}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(department.net)}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </Table>
                  </div>
                </section>
              ))}
            </section>
          ) : (
            emptyPayrollState
          )
        ) : zoneGroups.length > 0 ? (
          <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Payees by zone and client site</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Review each zone’s client sites and assigned payees. Guard pay is allocated by worked attendance days;
                pay without a resolvable attendance site is listed as unassigned. Post-PAYE additions and deduction
                line items are itemized for each payee.
              </p>
            </div>
            {zoneGroups.map((zone) => {
              const totals = zone.locations.reduce(
                (sum, location) => ({
                  days_worked: sum.days_worked + Number(location.days_worked || 0),
                  gross: sum.gross + Number(location.gross || 0),
                  additions: sum.additions + Number(location.additions || 0),
                  deductions: sum.deductions + Number(location.deductions || 0),
                  net: sum.net + Number(location.net || 0),
                }),
                { days_worked: 0, gross: 0, additions: 0, deductions: 0, net: 0 },
              );

              return (
                <section key={zone.key} className="space-y-2">
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{zone.name}</h3>
                  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                    <Table className="min-w-[1250px]">
                      <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          {[
                            'Client site',
                            'Guard / payee',
                            'Days worked',
                            'Gross',
                            'Post-PAYE additions',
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
                                {payee.payee_name || 'Unknown payee'}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                                {Number(payee.days_worked || 0).toLocaleString()}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                                {formatCurrencyMWK(Number(payee.gross || 0))}
                              </td>
                              <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                                <PayItemBreakdown items={payee.addition_breakdown} total={payee.additions} />
                              </td>
                              <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                                <PayItemBreakdown items={payee.deduction_breakdown} total={payee.deductions} />
                              </td>
                              <td className="px-3 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                                {formatCurrencyMWK(Number(payee.net || 0))}
                              </td>
                              <td className="px-3 py-2 text-right text-sm">
                                <div className="flex justify-end gap-3">
                                  {canDownloadPayslips && (
                                    <a
                                      href={safeRoute(singlePayslipRoute, {
                                        payroll: run.id,
                                        entry: payee.entry.id,
                                      })}
                                      className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                                    >
                                      Payslip
                                    </a>
                                  )}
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
                                </div>
                              </td>
                            </tr>
                          )),
                        )}
                      </tbody>
                      <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold dark:border-gray-800 dark:bg-gray-950">
                        <tr>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100" colSpan={2}>
                            Zone total
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                            {totals.days_worked.toLocaleString()}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(totals.gross)}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                            {formatCurrencyMWK(totals.additions)}
                          </td>
                          <td className="px-3 py-2 text-sm text-red-700 dark:text-red-300">
                            {formatCurrencyMWK(totals.deductions)}
                          </td>
                          <td className="px-3 py-2 text-sm text-gray-900 dark:text-gray-100">
                            {formatCurrencyMWK(totals.net)}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    </Table>
                  </div>
                </section>
              );
            })}
          </section>
        ) : (
          emptyPayrollState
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
