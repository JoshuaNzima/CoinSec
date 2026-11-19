import type { IncentiveStatus } from './incentiveTypes';

// ===================================================================
// Incentives presentation helpers (master Wave 3.1, Control Room)
// ===================================================================
// What the five pages used to each declare for themselves: a status-to-colour
// switch (three copies, none of them carrying a `dark:` counterpart), a
// month-name array (three copies), an unguarded `new Date(x).toLocaleDateString()`
// (six call sites, one of which formatted a nullable column) and a
// `getStatusBadge` twin. One definition each, here.
// ===================================================================

/** The month names, in calendar order - `month` is 1-based everywhere. */
export const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** `{ value, label }` pairs for a month `Select`, so no page rebuilds them. */
export const MONTH_OPTIONS: readonly { value: string; label: string }[] = MONTH_NAMES.map((label, index) => ({
  value: String(index + 1),
  label,
}));

/**
 * The years a period `Select` offers: two back and one forward from the
 * reference year, plus the selected year if it falls outside that window.
 *
 * The supervisor page hardcoded `[2024, 2025, 2026]`, so it would have gone
 * stale silently in 2027 and could not express a historical record either.
 */
export function incentiveYearOptions(selectedYear?: number, referenceYear = new Date().getFullYear()): number[] {
  const years: number[] = [];
  for (let year = referenceYear - 2; year <= referenceYear + 1; year += 1) {
    years.push(year);
  }
  if (selectedYear && !years.includes(selectedYear)) {
    years.push(selectedYear);
    years.sort((a, b) => a - b);
  }
  return years;
}

/** `"March 2026"`. The label both balance views print above their tables. */
export function periodLabel(year: number, month: number): string {
  const name = MONTH_NAMES[month - 1] ?? `Month ${month}`;
  return `${name} ${year}`;
}

/** The display metadata for one entry or record status. */
export interface StatusMeta {
  label: string;
  className: string;
}

const STATUS_META: Record<IncentiveStatus, StatusMeta> = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300',
  },
  approved: {
    label: 'Approved',
    className: 'bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300',
  },
  paid: {
    label: 'Paid',
    className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-500/10 text-red-700 border-red-500/30 dark:text-red-300',
  },
};

/** Badge text and classes for an incentive status, with a dark-mode legible pair. */
export function incentiveStatusMeta(status: string): StatusMeta {
  return STATUS_META[status as IncentiveStatus] ?? { label: status, className: 'bg-gray-500/10 text-gray-700 border-gray-500/30 dark:text-gray-300' };
}

const BALANCE_STATUS_META: Record<string, StatusMeta> = {
  active: { label: 'Active', className: 'bg-emerald-600 text-white border-emerald-600' },
  disbursed: { label: 'Disbursed', className: 'bg-blue-600 text-white border-blue-600' },
  processing: { label: 'Processing', className: 'bg-amber-600 text-white border-amber-600' },
};

/** Badge text and classes for a supervisor balance status. */
export function balanceStatusMeta(status: string): StatusMeta {
  return BALANCE_STATUS_META[status] ?? { label: status, className: 'bg-gray-500 text-white border-gray-500' };
}

/** The outcome metadata for one deduction's `resolution_type`. */
export interface ResolutionMeta {
  label: string;
  /** An `IconMapper` name. */
  icon: string;
  className: string;
}

const RESOLUTION_META: Record<string, ResolutionMeta> = {
  self_resolved: { label: 'Resolved by the supervisor', icon: 'check-circle', className: 'text-emerald-500' },
  control_room_resolved: { label: 'Resolved by the control room', icon: 'alert-circle', className: 'text-amber-500' },
  escalated: { label: 'Escalated', icon: 'x-circle', className: 'text-red-500' },
  unresolved: { label: 'Unresolved', icon: 'x-circle', className: 'text-red-500' },
};

/** How one deduction was resolved. Unknown values fall back to a neutral icon. */
export function resolutionMeta(type: string): ResolutionMeta {
  return RESOLUTION_META[type] ?? { label: type, icon: 'alert-circle', className: 'text-gray-500' };
}

/**
 * A locale date string, or an em dash for a null or unparseable value.
 *
 * The old pages called `new Date(entry.approved_at).toLocaleDateString()`
 * behind an `&&` guard, which worked, and
 * `new Date(entry.calculated_at).toLocaleDateString()` without one - that
 * column is non-nullable so it survived, but the same pattern applied to a
 * nullable field prints "Invalid Date" rather than nothing.
 */
export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString();
}

/** `"1 Mar 2026 - 31 Mar 2026"`. */
export function formatPeriodRange(start: string, end: string): string {
  const format = (value: string): string => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '—';
    return parsed.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  };
  return `${format(start)} - ${format(end)}`;
}

/** The `from`/`to` figures the shared `Pagination` prints. */
export function paginatorRange(paginator: {
  current_page: number;
  per_page: number;
  total: number;
}): { from: number; to: number } {
  const from = paginator.total === 0 ? 0 : (paginator.current_page - 1) * paginator.per_page + 1;
  const to = Math.min(paginator.current_page * paginator.per_page, paginator.total);
  return { from, to };
}
