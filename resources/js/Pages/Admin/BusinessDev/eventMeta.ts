import type { BadgeVariant } from '@/Components/ui/badge';

/**
 * Presentation for every client-event field, in one place.
 *
 * The status map is the important one: the dashboard used to colour a status
 * badge with a hand-written class per case, which meant the badge in the list
 * and the badge in the view dialog could drift apart. Both now read this map.
 *
 * The option lists mirror the constants on the `ClientEvent` model, which is
 * what `BusinessDevEventController@validateData` validates against. The
 * controller sends them as props, so the selects cannot offer a value the
 * server would reject.
 */

export interface StatusMeta {
  label: string;
  badge: BadgeVariant;
}

const EVENT_STATUS_META: Record<string, StatusMeta> = {
  planned: { label: 'Planned', badge: 'warning' },
  confirmed: { label: 'Confirmed', badge: 'success' },
  completed: { label: 'Completed', badge: 'secondary' },
  cancelled: { label: 'Cancelled', badge: 'destructive' },
};

const EVENT_CATEGORY_LABEL: Record<string, string> = {
  k9: 'K9 deployment',
  event_security: 'Event security',
  other: 'Other',
};

const BILLING_TYPE_LABEL: Record<string, string> = {
  per_event: 'Per event',
  per_hour: 'Per hour',
  per_day: 'Per day',
};

/** Presentation for an event's booking state. */
export function eventStatusMeta(status: string | null | undefined): StatusMeta {
  if (!status) return { label: 'Unspecified', badge: 'outline' };

  return EVENT_STATUS_META[status] ?? { label: status, badge: 'outline' };
}

/** `event_security` -> `Event security`. */
export function eventCategoryLabel(category: string | null | undefined): string {
  if (!category) return 'General';

  return EVENT_CATEGORY_LABEL[category] ?? category.replace(/_/g, ' ');
}

/** `per_event` -> `Per event`. */
export function billingTypeLabel(billingType: string | null | undefined): string {
  if (!billingType) return 'Per event';

  return BILLING_TYPE_LABEL[billingType] ?? billingType.replace(/_/g, ' ');
}

/**
 * The leading `YYYY-MM-DD` of a date, whether the API sent a plain date or the
 * ISO 8601 string a `date` cast serialises to. Slicing first keeps a UTC
 * midnight from sliding into the previous day in a negative offset.
 */
function datePart(value: string): string {
  return value.slice(0, 10);
}

/** `2026-09-29` or its ISO form -> `29 Sep 2026`. Falls back to `-`. */
export function formatEventDate(value: string | null | undefined): string {
  if (!value) return '-';

  const day = datePart(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return value;

  const parsed = new Date(`${day}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** The `YYYY-MM-DD` a date input needs, from either serialisation. */
export function dateInputValue(value: string | null | undefined): string {
  if (!value) return '';

  const day = datePart(value);

  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
}

/** `08:00:00` -> `08:00`. Returns an empty string for a null time. */
export function formatEventTime(value: string | null | undefined): string {
  if (!value) return '';

  return value.slice(0, 5);
}

/** `08:00` - `17:00`, or a single edge, or `-` when neither is set. */
export function formatEventTimeRange(start: string | null | undefined, end: string | null | undefined): string {
  const from = formatEventTime(start);
  const to = formatEventTime(end);

  if (from && to) return `${from} - ${to}`;
  if (from) return `From ${from}`;
  if (to) return `Until ${to}`;

  return '-';
}

/** `MWK 1,234,567` - event amounts are whole kwacha. */
export function formatEventMoney(amount: number | string | null | undefined): string {
  const numeric = Number(amount ?? 0);

  if (!Number.isFinite(numeric)) return 'MWK 0';

  return `MWK ${numeric.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

/** Month labels for the invoice dialog's period select, index 0 = January. */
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

/** The default event category, used when a dialog opens with no row. */
export const DEFAULT_EVENT_CATEGORY = 'event_security';

/** The default billing type, used when a dialog opens with no row. */
export const DEFAULT_BILLING_TYPE = 'per_event';

/** The default booking state, used when a dialog opens with no row. */
export const DEFAULT_EVENT_STATUS = 'planned';
