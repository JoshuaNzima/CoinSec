import type { BadgeVariant } from '@/Components/ui/badge';

// ===================================================================
// The Reports page's status vocabulary.
// ===================================================================
// Three vocabularies reach a report table - attendance status, incident
// severity and incident/down status - and every table on the page renders
// them the same way. The map lives here, in a module with no component in it,
// so `StatusBadge.tsx` exports its component and nothing else (a second,
// non-component export is what turns off React Fast Refresh for the module -
// the same reason `Components/ui/dialog-width.ts` exists, and the same rule
// `tools/lint-ratchet.cjs` enforces).
// ===================================================================

/**
 * Status and severity values, mapped to the `Badge` variant that reads right.
 *
 * Unlisted values fall through to `default`, so an unanticipated status from a
 * controller renders as a neutral chip rather than crashing the row.
 */
const VARIANT_BY_VALUE: Record<string, BadgeVariant> = {
  // Attendance
  present: 'success',
  late: 'warning',
  absent: 'destructive',
  half_day: 'secondary',

  // Incident and down lifecycle
  open: 'warning',
  pending: 'warning',
  in_progress: 'warning',
  escalated: 'destructive',
  resolved: 'success',
  closed: 'success',
  completed: 'success',
  cancelled: 'outline',

  // Incident severity
  low: 'outline',
  medium: 'secondary',
  high: 'warning',
  critical: 'destructive',
};

/** `half_day` -> `Half Day`. Every `_` becomes a space, then each word is capitalised. */
export function humaniseStatus(value: string): string {
  return value
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** The `Badge` variant for a status, severity or type value. */
export function statusVariant(value: string): BadgeVariant {
  return VARIANT_BY_VALUE[value] ?? 'default';
}
