// ===================================================================
// Guard filter option sets (design contract 6.3, Guards Access Step 6)
// ===================================================================
// The filter bar's dropdowns must offer exactly the values the controllers
// filter on. `DirectoryController::index` and `Guards\SupervisorController::
// guards` both run `where(column, $value)`, so a dropdown that offers a
// sentinel like `all` sends `where('status', 'all')` and returns an empty
// list. Every option below is a real stored value, and "no filter" is the
// empty string, which the controllers read as absent.
// ===================================================================

/** One entry in a guard filter dropdown. */
export interface GuardFilterOptionValue {
  value: string;
  label: string;
}

/**
 * The guard record's own `status` column.
 *
 * Source of truth is `Guard::getStatusColorAttribute()`; the labels match
 * `StatusBadge`'s `GUARD_STATUSES` map. Attendance state - on duty / off duty -
 * is deliberately absent: it lives on today's attendance row, not on the guard,
 * and is filtered by the separate `on_duty` flag.
 */
export const GUARD_PROFILE_STATUSES: GuardFilterOptionValue[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'dismissed', label: 'Dismissed' },
  { value: 'absconded', label: 'Absconded' },
  { value: 'resigned', label: 'Resigned' },
  { value: 'retired', label: 'Retired' },
];

/** The guard record's `guard_type` column. */
export const GUARD_TYPE_OPTIONS: GuardFilterOptionValue[] = [
  { value: 'permanent', label: 'Permanent' },
  { value: 'reliever', label: 'Reliever' },
  { value: 'standby', label: 'Standby' },
];

/**
 * Coerce a value that arrived in the query string - or in the payload's
 * `filters` prop - into one of `allowed`, or `''` for "no filter".
 *
 * This is what stops an old bookmark carrying `status=on_duty` or
 * `guard_type=all` from filtering the list down to nothing.
 */
export function normaliseFilterValue(value: string | null | undefined, allowed: GuardFilterOptionValue[]): string {
  if (!value) return '';
  return allowed.some((option) => option.value === value) ? value : '';
}
