import type { PageProps } from '@/types';

// ===================================================================
// Incentives cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape the three controllers behind this surface return:
// `ControlRoom\IncentiveViewController` (index, entries, supervisorIncentives)
// and `ControlRoom\SupervisorIncentiveBalanceController` (index, myBalance).
//
// Every page declared its own copy of these before - `IncentiveEntry` twice,
// `Stats` twice, month-name arrays in three files - so the dashboard, the
// entries list and the supervisor records could disagree about what a row was.
// ===================================================================

/** The four states an incentive entry or supervisor record moves through. */
export type IncentiveStatus = 'pending' | 'approved' | 'paid' | 'rejected';

/** One row of the shared paginator shape Laravel's `paginate()` returns. */
export interface IncentivePaginator<Row> {
  data: Row[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

/** The guard a row belongs to, as the tables and the balances view name it. */
export interface IncentiveGuardRef {
  name: string;
  employee_id?: string | null;
  position?: string | null;
  /** Present on the balances query, which selects the guard's role. */
  employee_role?: string | null;
}

/** An incentive type, as `entries()` selects it for the filter select. */
export interface IncentiveTypeOption {
  id: number;
  name: string;
  category: string;
}

/** One incentive entry, as `entries()` maps `IncentiveEntry`. */
export interface IncentiveEntryRow {
  id: number;
  guard_relation?: IncentiveGuardRef | null;
  incentive_type?: IncentiveTypeOption | null;
  incentive_rule?: { name: string } | null;
  period_start: string;
  period_end: string;
  base_amount: number;
  calculated_amount: number;
  final_amount: number;
  status: IncentiveStatus;
  calculated_at: string;
  approved_at?: string | null;
  paid_at?: string | null;
}

/** The two status figures the dashboard's first card prints. */
export interface IncentiveSystemStats {
  total_types: number;
  total_rules: number;
  pending_entries: number;
  approved_entries: number;
  paid_entries: number;
  pending_amount: number;
  paid_amount_mtd: number;
}

/** The legacy supervisor-incentive figures the dashboard's second card prints. */
export interface SupervisorIncentiveStats {
  total_profiles: number;
  pending_calculations: number;
  approved_pending_payment: number;
  pending_amount_total: number;
}

/** The dashboard payload `IncentiveViewController::index` sends. */
export interface IncentivePageData {
  stats: {
    incentive_system: IncentiveSystemStats;
    supervisor_incentives: SupervisorIncentiveStats;
  };
  recentEntries: IncentiveEntryRow[];
}

export type IncentivePageProps = PageProps & IncentivePageData;

/** The filter set `entries()` round-trips through the query string. */
export interface EntryServerFilters {
  status: string;
  type_id: string | number | null;
  period_start: string | null;
  period_end: string | null;
}

/** The payload `IncentiveViewController::entries` sends. */
export interface EntryPageData {
  entries: IncentivePaginator<IncentiveEntryRow>;
  types: IncentiveTypeOption[];
  statuses: IncentiveStatus[];
  filters: EntryServerFilters;
}

export type EntryPageProps = PageProps & EntryPageData;

/**
 * One supervisor's monthly incentive record.
 *
 * The model stores the month as a `period_start`/`period_end` pair, not as
 * `year`/`month` columns, and its deduction total is `total_deductions`. Both
 * the old page and the old controller treated it as a `year`/`month` row with a
 * `deductions` column, so the query named columns that do not exist.
 */
export interface SupervisorRecordRow {
  id: number;
  guard_relation?: IncentiveGuardRef | null;
  period_start: string;
  period_end: string;
  base_amount: number;
  performance_bonus: number;
  total_deductions: number;
  net_amount: number;
  status: IncentiveStatus;
  guards_count?: number | null;
  absences_count?: number | null;
  uncovered_sites_count?: number | null;
  calculated_at?: string | null;
  approved_at?: string | null;
  notes?: string | null;
}

/**
 * An active supervisor profile, shown as a chip above the records table.
 *
 * The controller loads the profile's guard through the model's `guardRelation`,
 * so the payload key is `guard_relation`.
 */
export interface SupervisorProfileRow {
  id: number;
  guard_relation?: { name: string } | null;
  base_amount: number;
  is_active: boolean;
}

/** The four figures `supervisorIncentives()` computes for the period. */
export interface SupervisorPeriodStats {
  total_pending: number;
  total_approved: number;
  total_paid: number;
  pending_amount: number;
}

/** The filter set `supervisorIncentives()` round-trips. */
export interface SupervisorServerFilters {
  year: number | string;
  month: number | string;
  status: string;
}

/** The payload `IncentiveViewController::supervisorIncentives` sends. */
export interface SupervisorPageData {
  records: IncentivePaginator<SupervisorRecordRow>;
  stats: SupervisorPeriodStats;
  profiles: SupervisorProfileRow[];
  filters: SupervisorServerFilters;
}

export type SupervisorPageProps = PageProps & SupervisorPageData;

/** One supervisor balance row, as `SupervisorIncentiveBalanceController::index` maps it. */
export interface SupervisorBalanceRow {
  id: number;
  guard_id: number;
  /** `SupervisorIncentiveBalance::with('guardRelation')` - the key it serialises to. */
  guard_relation?: IncentiveGuardRef | null;
  base_amount: number;
  current_balance: number;
  total_deductions: number;
  status: string;
  final_disbursed_amount?: number | null;
}

/** The period totals above the balances table. */
export interface SupervisorBalanceSummary {
  total_base: number;
  total_deductions: number;
  total_pending_disbursement: number;
  supervisor_count: number;
}

/** The year/month every balance view is scoped to. */
export interface BalancePeriod {
  year: number;
  month: number;
}

/** The payload `SupervisorIncentiveBalanceController::index` sends. */
export interface BalancesPageData {
  balances: IncentivePaginator<SupervisorBalanceRow>;
  summary: SupervisorBalanceSummary;
  filters: BalancePeriod;
  /** Built server-side, so both balance views label the period identically. */
  periodLabel: string;
}

export type BalancesPageProps = PageProps & BalancesPageData;

/** One deduction taken from a supervisor's monthly balance. */
export interface BalanceDeductionRow {
  id: number;
  deduction_amount: number;
  reason: string;
  resolution_type: string;
  deducted_at: string;
}

/** An unresolved issue that would become a deduction if left alone. */
export interface PendingDownRow {
  id: number;
  title: string;
  type: string;
  guard?: { name: string } | null;
  site?: { name: string } | null;
  created_at: string;
  potential_deduction: number;
}

/** The single supervisor's own balance, as `myBalance()` sends it. */
export interface MyBalanceData {
  guard_id: number;
  year: number;
  month: number;
  base_amount: number;
  current_balance: number;
  total_deductions: number;
  deduction_count: number;
  status: string;
  disbursed_amount?: number | null;
}

export interface MyBalancePageData {
  balance: MyBalanceData | null;
  recentDeductions: BalanceDeductionRow[];
  pendingDowns: {
    count: number;
    potential_deduction: number;
    downs: PendingDownRow[];
  };
  /** Present when the viewer holds no supervisor record at all. */
  message?: string;
  periodLabel?: string;
}

export type MyBalancePageProps = PageProps & MyBalancePageData;
