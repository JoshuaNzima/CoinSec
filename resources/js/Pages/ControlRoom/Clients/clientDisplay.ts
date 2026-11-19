import type {
  ClientAssignmentsBySite,
  ClientPaginator,
  ClientSiteAssignment,
  ClientSiteRow,
  ClientStatus,
} from './clientTypes';

// ===================================================================
// Client presentation helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The derivations the two page bodies used to compute inline: the status
// badge, the site/guard pluralisation, the pagination range and the
// assignment lookup. Extracting them keeps the pages shells and gives the
// list, the row and the paginator one definition each.
// ===================================================================

/** The label a client status is shown under. */
export function clientStatusLabel(status: string): string {
  if (status === 'active') return 'Active';
  if (status === 'inactive') return 'Inactive';
  return status;
}

/**
 * The badge classes for a client status.
 *
 * Both branches carry a `dark:` twin (contract 1.4.3) - the page used to
 * render `bg-emerald-100` with no dark counterpart.
 */
export function clientStatusBadgeClass(status: string): string {
  if (status === 'active') {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
  }
  return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
}

/** `1 site` / `3 sites`. */
export function siteCountLabel(count: number): string {
  return `${count} site${count === 1 ? '' : 's'}`;
}

/** `1 guard` / `4 guards`. */
export function guardCountLabel(count: number): string {
  return `${count} guard${count === 1 ? '' : 's'}`;
}

/** The two initials a client avatar shows, from the first two words of a name. */
export function clientInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/** One rendered page range: what the paginator states under the list. */
export interface ClientPageRange {
  from: number;
  to: number;
  total: number;
}

/**
 * The "showing X to Y of Z" figures.
 *
 * Read from the paginator's own `from`/`to`/`total` - the columns Laravel
 * sends - rather than the `meta` object the old body read and never received.
 * Falls back to the page's own bounds only if the server omits them.
 */
export function clientPageRange(paginator: ClientPaginator): ClientPageRange {
  const pageLength = paginator.data.length;
  return {
    from: paginator.from ?? (pageLength > 0 ? 1 : 0),
    to: paginator.to ?? pageLength,
    total: paginator.total ?? pageLength,
  };
}

/** The active assignments at one site, `[]` when the site has none. */
export function assignmentsForSite(
  assignmentsBySite: ClientAssignmentsBySite,
  siteId: number,
): ClientSiteAssignment[] {
  return assignmentsBySite[String(siteId)] ?? [];
}

/** The active guards, which are the only ones `assignGuard` accepts. */
export function activeGuards<T extends { status?: string | null }>(guards: T[]): T[] {
  return guards.filter((guard) => guard.status === 'active');
}

/** The sites a client's assignment pickers offer, which are its own sites. */
export function assignableSites(sites: ClientSiteRow[] | undefined): ClientSiteRow[] {
  return sites ?? [];
}

/** How many guards the whole client currently has assigned, across its sites. */
export function assignedGuardCount(assignmentsBySite: ClientAssignmentsBySite): number {
  return Object.values(assignmentsBySite).reduce((total, assignments) => total + assignments.length, 0);
}

/** Narrow a server status string to the two the client table carries. */
export function isClientStatus(value: string): value is ClientStatus {
  return value === 'active' || value === 'inactive';
}
