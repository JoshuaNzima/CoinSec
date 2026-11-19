import type { BadgeVariant } from '@/Components/ui/badge';
import type { LeadStatus } from './types';

/**
 * Presentation for each pipeline stage - the single source of truth for the
 * board columns, the funnel bars on the analytics page and the status badges in
 * the table. One entry per stage in `Lead::STATUSES`, so a stage added to the
 * model surfaces everywhere at once instead of in three hand-maintained lists.
 */

/** The funnel, in order. Mirrors `Lead::STATUSES` on the backend. */
export const LEAD_STAGES: LeadStatus[] = ['new', 'contacted', 'qualified', 'converted', 'lost'];

export interface StageMeta {
  /** Human label for the stage. */
  label: string;
  /** One line explaining what the stage means, used by the board headers. */
  hint: string;
  /** Lucide icon name, resolved through `IconMapper`. */
  icon: string;
  /** `Badge` variant for this stage. */
  badge: BadgeVariant;
  /** Tailwind classes for the funnel bar on the analytics page. */
  bar: string;
  /** Tailwind classes for the board column's top rule. */
  rule: string;
}

export const STAGE_META: Record<LeadStatus, StageMeta> = {
  new: {
    label: 'New',
    hint: 'Captured, not yet contacted',
    icon: 'Sparkles',
    badge: 'secondary',
    bar: 'bg-coin-400',
    rule: 'bg-coin-400',
  },
  contacted: {
    label: 'Contacted',
    hint: 'First conversation made',
    icon: 'PhoneCall',
    badge: 'secondary',
    bar: 'bg-coin-600',
    rule: 'bg-coin-600',
  },
  qualified: {
    label: 'Qualified',
    hint: 'Budget and need confirmed',
    icon: 'BadgeCheck',
    badge: 'warning',
    bar: 'bg-amber-500',
    rule: 'bg-amber-500',
  },
  converted: {
    label: 'Converted',
    hint: 'Became a client',
    icon: 'CircleCheckBig',
    badge: 'success',
    bar: 'bg-emerald-500',
    rule: 'bg-emerald-500',
  },
  lost: {
    label: 'Lost',
    hint: 'Went elsewhere or went cold',
    icon: 'CircleSlash',
    badge: 'destructive',
    bar: 'bg-red-500',
    rule: 'bg-red-500',
  },
};

/**
 * Resolve presentation for a stage string that came off the wire.
 *
 * A lead's status is a free-form column, so an unrecognised value must not
 * crash a board column - it falls back to the `new` presentation.
 */
export function stageMeta(status: string): StageMeta {
  return STAGE_META[status as LeadStatus] ?? STAGE_META.new;
}

/** The stage label, or the raw value when the stage is unrecognised. */
export function stageLabel(status: string): string {
  return STAGE_META[status as LeadStatus]?.label ?? status;
}

/**
 * The score band a lead falls into, so the badge colour and the wording agree.
 * Bands are generous at the top because `Lead::calculateScore` already rewards
 * contact completeness, source quality and funnel progress.
 */
export interface ScoreBand {
  label: string;
  className: string;
}

const SCORE_BANDS: Array<{ min: number; band: ScoreBand }> = [
  {
    min: 80,
    band: {
      label: 'Hot',
      className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
    },
  },
  {
    min: 55,
    band: { label: 'Warm', className: 'bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200' },
  },
  {
    min: 0,
    band: { label: 'Cold', className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100' },
  },
];

export function scoreBand(score: number | null | undefined): ScoreBand {
  const value = score ?? 0;

  return (SCORE_BANDS.find((entry) => value >= entry.min) ?? SCORE_BANDS[SCORE_BANDS.length - 1]).band;
}
