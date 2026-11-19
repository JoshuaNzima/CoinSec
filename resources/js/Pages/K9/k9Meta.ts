import type { BadgeVariant } from '@/Components/ui/badge';

/**
 * Presentation for every K9 status, in one place.
 *
 * Each map is keyed by the value the model stores, so the colour and the label
 * cannot disagree between the table, the board and the form. Unknown values
 * fall back rather than throwing: a status is a free-form column, and a roster
 * that blanks because one row holds an unexpected word is worse than one that
 * shows the raw value in a neutral badge.
 */

export interface StatusMeta {
  label: string;
  badge: BadgeVariant;
}

const DOG_STATUS_META: Record<string, StatusMeta> = {
  active: { label: 'Active', badge: 'success' },
  on_patrol: { label: 'On patrol', badge: 'secondary' },
  rest: { label: 'Rest', badge: 'warning' },
  off_duty: { label: 'Off duty', badge: 'outline' },
  retired: { label: 'Retired', badge: 'default' },
};

const HANDLER_STATUS_META: Record<string, StatusMeta> = {
  active: { label: 'Active', badge: 'success' },
  on_leave: { label: 'On leave', badge: 'warning' },
  inactive: { label: 'Inactive', badge: 'outline' },
};

const DEPLOYMENT_STATUS_META: Record<string, StatusMeta> = {
  planned: { label: 'Planned', badge: 'secondary' },
  active: { label: 'Active', badge: 'success' },
  completed: { label: 'Completed', badge: 'default' },
  cancelled: { label: 'Cancelled', badge: 'destructive' },
};

const HANDLER_RANK_META: Record<string, string> = {
  handler: 'Handler',
  senior_handler: 'Senior handler',
  unit_lead: 'Unit lead',
};

/** Presentation for a dog's operational state. */
export function dogStatusMeta(status: string | null | undefined): StatusMeta {
  if (!status) return { label: 'Unspecified', badge: 'outline' };

  return DOG_STATUS_META[status] ?? { label: status, badge: 'outline' };
}

/** Presentation for a handler's availability. */
export function handlerStatusMeta(status: string | null | undefined): StatusMeta {
  if (!status) return { label: 'Unspecified', badge: 'outline' };

  return HANDLER_STATUS_META[status] ?? { label: status, badge: 'outline' };
}

/** Presentation for a deployment's state. */
export function deploymentStatusMeta(status: string | null | undefined): StatusMeta {
  if (!status) return { label: 'Unspecified', badge: 'outline' };

  return DEPLOYMENT_STATUS_META[status] ?? { label: status, badge: 'outline' };
}

/** `senior_handler` -> `Senior handler`. */
export function handlerRankLabel(rank: string | null | undefined): string {
  if (!rank) return 'Handler';

  return HANDLER_RANK_META[rank] ?? rank.replace(/_/g, ' ');
}

/** `explosive_detection` -> `Explosive detection`. */
export function certificationLabel(name: string | null | undefined): string {
  if (!name) return 'Certification';

  const spaced = name.replace(/_/g, ' ');

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** `2026-09-29` -> `29 Sep 2026`. Falls back to `-`. */
export function formatK9Date(value: string | null | undefined): string {
  if (!value) return '-';
  const parsed = new Date(value.length > 10 ? value.replace(' ', 'T') : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** `2026-09-29 08:00:00` -> `29 Sep 2026, 08:00`. Falls back to `-`. */
export function formatK9DateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const parsed = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * How a certification's expiry reads, or `null` when it carries no date.
 * `tone` drives the badge colour so the wording and the colour agree.
 */
export interface ExpiryState {
  label: string;
  tone: 'neutral' | 'warning' | 'destructive';
}

/** Days before expiry at which a certification starts reading as "due". */
export const EXPIRY_WARNING_DAYS = 60;

export function certificationExpiry(expiresAt: string | null | undefined): ExpiryState | null {
  if (!expiresAt) return null;

  const end = new Date(`${expiresAt.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(end.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = Math.round((end.getTime() - today.getTime()) / 86_400_000);

  if (days < 0) return { label: `Expired ${Math.abs(days)}d ago`, tone: 'destructive' };
  if (days === 0) return { label: 'Expires today', tone: 'destructive' };
  if (days <= EXPIRY_WARNING_DAYS) return { label: `${days}d left`, tone: 'warning' };

  return { label: `${days}d left`, tone: 'neutral' };
}

/** Badge variant for an expiry tone. */
export function expiryVariant(tone: 'neutral' | 'warning' | 'destructive'): BadgeVariant {
  if (tone === 'destructive') return 'destructive';
  if (tone === 'warning') return 'warning';

  return 'outline';
}

/**
 * The worst expiry state across a dog's certifications - expired beats due,
 * due beats current. This is what the roster row flags, so a dog with one
 * lapsed certification is visible without opening its records.
 */
export function worstCertificationExpiry(certifications: Array<{ expires_at: string | null }>): ExpiryState | null {
  const states = certifications
    .map((certification) => certificationExpiry(certification.expires_at))
    .filter((state): state is ExpiryState => state !== null);

  if (states.length === 0) return null;

  const rank: Record<ExpiryState['tone'], number> = { destructive: 0, warning: 1, neutral: 2 };
  const worst = [...states].sort((a, b) => rank[a.tone] - rank[b.tone])[0];

  return worst.tone === 'neutral' ? null : worst;
}
