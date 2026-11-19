import type { Campaign } from './types';

/**
 * Presentation for a campaign's channel and status, in one place.
 *
 * The overview, the detail dialog and the campaign form all label these the
 * same way, so a value added to `MarketingCampaign::STATUSES` on the backend is
 * a single edit here rather than three.
 */

type BadgeVariant = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';

export interface CampaignStatusMeta {
  label: string;
  badge: BadgeVariant;
}

const STATUS_META: Record<string, CampaignStatusMeta> = {
  planned: { label: 'Planned', badge: 'secondary' },
  active: { label: 'Active', badge: 'success' },
  paused: { label: 'Paused', badge: 'warning' },
  completed: { label: 'Completed', badge: 'default' },
};

/** Status presentation, falling back to the raw value for an unknown status. */
export function campaignStatusMeta(status: string): CampaignStatusMeta {
  return STATUS_META[status] ?? { label: status || 'Unspecified', badge: 'outline' };
}

/** `social_media` -> `Social media`. */
export function channelLabel(channel: string | null | undefined): string {
  if (!channel) return 'Unspecified';

  const spaced = channel.replace(/_/g, ' ');

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** `MWK 1,234` - budgets are whole kwacha, never cents. */
export function formatBudget(amount: number | string | null | undefined): string {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;

  return `MWK ${Number.isFinite(numeric as number) ? Number(numeric).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '0'}`;
}

/** `2026-09-29` -> `29 Sep 2026`. Falls back to `-`. */
export function formatCampaignDate(value: string | null | undefined): string {
  if (!value) return '-';
  const parsed = new Date(value.length > 10 ? value.replace(' ', 'T') : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** `29 Sep 2026` for a start/end pair, collapsing a single-day campaign. */
export function formatCampaignRange(campaign: Pick<Campaign, 'start_date' | 'end_date'>): string {
  const start = formatCampaignDate(campaign.start_date);
  const end = formatCampaignDate(campaign.end_date);

  if (start === '-' && end === '-') return 'No dates set';
  if (start === end) return start;

  return `${start} - ${end}`;
}
