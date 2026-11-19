import type { DownStatus, DownType } from '../types';

// ===================================================================
// The Downs page's status and type vocabulary (master Wave 2.5).
// ===================================================================
// Two vocabularies reach a down card - its lifecycle `status` and its `type` -
// and every card renders them the same way. The maps live here, in a module
// with no component in it, so `DownCard.tsx` exports its component and nothing
// else (a second, non-component value export is what turns off React Fast
// Refresh for the module - the same reason `Reports/components/statusTone.ts`
// exists, and the same rule `tools/lint-ratchet.cjs` enforces).
//
// Every colour carries a `dark:` counterpart: a light-mode-only class paints
// unreadable text in one of the two themes (contract 8.13).
// ===================================================================

/** How a down's status reads on a card: its label, accent, icon and badge. */
export interface DownStatusTone {
  label: string;
  /** The accent colour for the status text, in both themes. */
  colour: string;
  /** The `IconMapper` name the status renders. */
  icon: string;
  /** The badge surface - background, text and border, in both themes. */
  badgeClass: string;
}

const STATUS_TONES: Record<DownStatus, DownStatusTone> = {
  open: {
    label: 'Open',
    colour: 'text-blue-600 dark:text-blue-400',
    icon: 'AlertCircle',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  },
  escalated: {
    label: 'Escalated',
    colour: 'text-amber-600 dark:text-amber-400',
    icon: 'TrendingUp',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  resolved: {
    label: 'Resolved',
    colour: 'text-emerald-600 dark:text-emerald-400',
    icon: 'CheckCircle',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  absconding: {
    label: 'Absconding',
    colour: 'text-purple-600 dark:text-purple-400',
    icon: 'ShieldAlert',
    badgeClass:
      'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
  },
};

/** How a down's type reads on a card: its label and accent colour. */
export interface DownTypeTone {
  label: string;
  colour: string;
}

const TYPE_TONES: Record<DownType, DownTypeTone> = {
  guard_absent: { label: 'Guard Absent', colour: 'text-orange-600 dark:text-orange-400' },
  site_unmanned: { label: 'Site Unmanned', colour: 'text-red-600 dark:text-red-400' },
  other: { label: 'Other', colour: 'text-gray-600 dark:text-gray-400' },
};

/**
 * A status's tone.
 *
 * An unlisted status from a controller falls through to `open` rather than
 * crashing the card - the map is closed at compile time but the payload is not.
 */
export function downStatusTone(status: DownStatus): DownStatusTone {
  return STATUS_TONES[status] ?? STATUS_TONES.open;
}

/** A type's tone, with the same fallback for an unanticipated value. */
export function downTypeTone(type: DownType): DownTypeTone {
  return TYPE_TONES[type] ?? TYPE_TONES.other;
}

/** The `<option>`s the report forms render, so the three cannot drift. */
export const DOWN_TYPE_OPTIONS: ReadonlyArray<{ value: DownType; label: string }> = [
  { value: 'guard_absent', label: 'Guard absent' },
  { value: 'site_unmanned', label: 'Site unmanned' },
  { value: 'other', label: 'Other' },
];
