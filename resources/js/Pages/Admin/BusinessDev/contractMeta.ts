import type { BadgeVariant } from '@/Components/ui/badge';

/**
 * Presentation for a contract's status, in one place.
 *
 * Every surface that shows a contract status - the filter, the table badge and
 * the mobile card badge - reads this map, which is why the desktop badge can no
 * longer disagree with the mobile one. It previously hardcoded red for every
 * status, so an active contract and an expired one looked identical.
 */

export interface ContractStatusMeta {
  label: string;
  badge: BadgeVariant;
}

const STATUS_META: Record<string, ContractStatusMeta> = {
  draft: { label: 'Draft', badge: 'secondary' },
  active: { label: 'Active', badge: 'success' },
  expired: { label: 'Expired', badge: 'destructive' },
  terminated: { label: 'Terminated', badge: 'outline' },
};

/** Status presentation, falling back to the raw value for an unknown status. */
export function contractStatusMeta(status: string | null | undefined): ContractStatusMeta {
  if (!status) return { label: 'Unspecified', badge: 'outline' };

  return STATUS_META[status] ?? { label: status, badge: 'outline' };
}

/** `MWK 1,234,567` - contract values are whole kwacha, never cents. */
export function formatContractValue(amount: number | string | null | undefined): string {
  const numeric = Number(amount ?? 0);

  if (!Number.isFinite(numeric)) return 'MWK 0';

  return `MWK ${numeric.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

/** `2026-09-29` -> `29 Sep 2026`. Falls back to `-`. */
export function formatContractDate(value: string | null | undefined): string {
  if (!value) return '-';
  const parsed = new Date(value.length > 10 ? value.replace(' ', 'T') : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** `29 Sep 2026 - 29 Sep 2027`, collapsing when only one date is set. */
export function formatContractRange(contract: Pick<ContractRangeSource, 'start_date' | 'end_date'>): string {
  const start = formatContractDate(contract.start_date);
  const end = formatContractDate(contract.end_date);

  if (start === '-' && end === '-') return 'No dates set';
  if (end === '-') return `From ${start}`;
  if (start === '-') return `Until ${end}`;

  return `${start} - ${end}`;
}

/** The minimal shape the range formatter reads. */
interface ContractRangeSource {
  start_date: string | null;
  end_date: string | null;
}

/**
 * How long a contract has left, or how long ago it lapsed. Returns `null` when
 * the contract carries no end date, so the caller can omit the line entirely
 * rather than print a meaningless "0 days".
 */
export interface ContractExpiry {
  label: string;
  /** `warning` when the contract lapses soon, so the badge can be amber. */
  tone: 'neutral' | 'warning' | 'destructive';
}

/** Days before expiry at which a contract starts reading as "due". */
const EXPIRY_WARNING_DAYS = 30;

export function contractExpiry(endDate: string | null | undefined): ContractExpiry | null {
  if (!endDate) return null;

  const end = new Date(`${endDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Math.round((end.getTime() - today.getTime()) / 86_400_000);

  if (days < 0) return { label: `Lapsed ${Math.abs(days)} days ago`, tone: 'destructive' };
  if (days === 0) return { label: 'Lapses today', tone: 'destructive' };
  if (days <= EXPIRY_WARNING_DAYS) return { label: `${days} days left`, tone: 'warning' };

  return { label: `${days} days left`, tone: 'neutral' };
}
