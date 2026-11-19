import type { PageProps } from '@/types';

// ===================================================================
// Clients cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\ClientsController` actually returns.
// The two pages used to read their props through unchecked casts, so
// nothing checked that `stats`, `client.sites` or a site's `qr_code` were ever
// sent - and two of the three were not. Declaring the controller's real
// payload here is what lets each page drop the cast for a typed
// `usePage<XPageProps>()` (core 1.1, design contract 8.9).
// ===================================================================

/** The two statuses the clients table carries (`where('status', ...)`). */
export type ClientStatus = 'active' | 'inactive';

/** A Laravel paginator link, as Inertia serialises it. */
export interface ClientPaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

/** One client row, as `ClientsController::index` sends it. */
export interface ClientRow {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  contact_person?: string | null;
  status: ClientStatus | string;
  /** `withCount('sites')` - always present on the list payload. */
  sites_count: number;
  /** Not sent by the controller today; read defensively by the row. */
  guards_count?: number | null;
  contracts_count?: number | null;
}

/**
 * The index's paginator.
 *
 * The controller paginates 20 per page, so the page needs the real `from`,
 * `to` and `total` - the old body read a `meta` object Laravel never sends and
 * fell back to the page length, which reported "1 to 20 of 20" on every page.
 */
export interface ClientPaginator {
  data: ClientRow[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  links: ClientPaginationLink[];
}

/** The four headline figures `ClientsController::index` counts. */
export interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  with_sites: number;
}

/** The filter values the index round-trips through the query string. */
export interface ClientServerFilters {
  search?: string | null;
  status?: string | null;
}

/** The payload `ClientsController::index` renders the list page with. */
export interface ClientIndexPageData {
  clients: ClientPaginator;
  filters: ClientServerFilters;
  stats: ClientStats;
}

export type ClientIndexPageProps = PageProps & ClientIndexPageData;

/** A site, as the show page's client relation sends it. */
export interface ClientSiteRow {
  id: number;
  client_id: number;
  name: string;
  status?: string | null;
  /** The controller selects this column because the QR panel renders it. */
  qr_code?: string | null;
}

/** The client whose book the show page is displaying. */
export interface ClientDetail {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  contact_person?: string | null;
  status: ClientStatus | string;
  supervisor_id?: number | null;
  supervisor?: { id: number; name: string } | null;
  sites: ClientSiteRow[];
}

/** A guard selectable into a site assignment, as the show page lists them. */
export interface ClientGuardOption {
  id: number;
  name: string;
  status?: string | null;
  position?: string | null;
}

/** A supervisor selectable for the client, as the show page lists them. */
export interface ClientSupervisorOption {
  id: number;
  name: string;
}

/** One active site assignment, as the show page's `assignmentsBySite` maps it. */
export interface ClientSiteAssignment {
  id: number;
  guard: { id: number; name: string } | null;
  client_site_id: number;
}

/**
 * The show page's assignment map, keyed by client-site id.
 *
 * `groupBy` in the controller returns integer keys, but every JSON object key
 * arrives as a string, so the lookup is `assignmentsBySite[String(site.id)]`.
 */
export type ClientAssignmentsBySite = Record<string, ClientSiteAssignment[]>;

/** The payload `ClientsController::show` renders the detail page with. */
export interface ClientShowPageData {
  client: ClientDetail;
  guards: ClientGuardOption[];
  supervisors: ClientSupervisorOption[];
  assignmentsBySite: ClientAssignmentsBySite;
}

export type ClientShowPageProps = PageProps & ClientShowPageData;

/**
 * The assign-a-guard-to-a-site form's payload.
 *
 * Both ids are strings: they arrive from a `<select>` and the controller
 * validates them as `exists:` keys. The field is `client_site_id` because that
 * is the name `assignGuard` validates - the old page posted `site_id` to a
 * route that did not exist at all.
 */
export interface GuardAssignFormData {
  client_site_id: string;
  guard_id: string;
}

/** The assign-a-supervisor form's payload. */
export interface SupervisorAssignFormData {
  supervisor_id: string;
}

/**
 * One confirm-to-remove step, as the assignments panel holds it.
 *
 * `null` when nothing is pending, which is what keeps the dialog closed - the
 * page used to call the browser's blocking `confirm()`, which the design
 * contract's dialog rules (7.2.4-7.2.5) replace with `ConfirmDialog`.
 */
export interface PendingAssignmentRemoval {
  assignmentId: number;
  guardName: string;
  siteName: string;
}
