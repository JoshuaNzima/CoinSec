import type { FlagRow, FlagStatus } from './flagTypes';

// ===================================================================
// Flags presentation helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The label, colour and target-name derivations the list and the detail pages
// both need. They used to be re-declared in each page body - the status colour
// map twice, the "is this a guard" test twice - which is how the two fell out
// of step. One definition, both pages read it.
// ===================================================================

/** The human label for each of `Flag::STATUSES`. */
export const FLAG_STATUS_LABELS: Record<FlagStatus, string> = {
  pending_review: 'Pending Review',
  under_review: 'Under Review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

/** The badge classes for each status, every one carrying its `dark:` twin. */
const FLAG_STATUS_CLASSES: Record<FlagStatus, string> = {
  pending_review: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  under_review: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
  resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
  dismissed: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
};

/** The neutral badge classes an unknown status falls back to. */
const FLAG_STATUS_FALLBACK = 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';

/** Turn a stored status into its label, or `'Unknown'` for a value outside the enum. */
export function flagStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Unknown';
  return FLAG_STATUS_LABELS[status as FlagStatus] ?? status.replace(/_/g, ' ');
}

/** Turn a stored status into badge classes that are readable in both themes. */
export function flagStatusClasses(status: string | null | undefined): string {
  if (!status) return FLAG_STATUS_FALLBACK;
  return FLAG_STATUS_CLASSES[status as FlagStatus] ?? FLAG_STATUS_FALLBACK;
}

/**
 * Whether a flag is attached to a guard.
 *
 * The `flaggable_type` column is polymorphic and has held three spellings over
 * the table's life: the short `guard`/`Guard` the create form posts today, and
 * the fully-qualified `App\Models\Guards\Guard` the Down and Incident services
 * write. The old list tested `type.includes('Guard')` with a capital G, so
 * every flag created through the UI - which stores the lowercase `guard` -
 * rendered as "User". Normalising to the last path segment and lowercasing it
 * matches all three.
 */
export function flagIsGuard(flaggableType: string | null | undefined): boolean {
  if (!flaggableType) return false;
  const segment = flaggableType.split('\\').pop() ?? flaggableType;
  return segment.toLowerCase().includes('guard');
}

/** The `Guard` / `User` label for a flag's polymorphic type. */
export function flagTypeLabel(flaggableType: string | null | undefined): string {
  return flagIsGuard(flaggableType) ? 'Guard' : 'User';
}

/** What a flag is about: the target's name, or a type-prefixed id when it has none. */
export function flagTargetName(flag: FlagRow): string {
  const name = flag.flaggable?.name;
  if (name) return name;
  if (flag.flaggable?.id) {
    return `${flagTypeLabel(flag.flaggable_type)} #${flag.flaggable.id}`;
  }
  return 'Unknown target';
}

/** A short, locale-formatted date, or an em dash when the column is empty. */
export function formatFlagDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

/** The first page an empty list should report, so the pager's `from` is a number. */
export function flagPageRange(paginator: {
  from?: number | null;
  to?: number | null;
  total?: number;
}): { from: number; to: number; total: number } {
  return {
    from: paginator.from ?? 0,
    to: paginator.to ?? 0,
    total: paginator.total ?? 0,
  };
}
