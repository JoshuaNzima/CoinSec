import type { IncidentTaxonomyMeta } from '@/types/incidents';
import type { PageProps } from '@/types';

// ===================================================================
// Incidents cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\IncidentController` actually returns.
// The five pages used to declare their own loose `Incident` type inline - four
// slightly different ones - and read their props through an unchecked cast,
// so the list, the detail view, the edit form and the print sheet could each
// disagree about what an incident is. Declaring them once here is what lets
// every page drop its cast for a typed `usePage<...PageProps>()` (core 1.1,
// design contract 8.9).
//
// The relation keys are snake_case because that is what Eloquent emits, not a
// guess: a probe on 2026-10-09 dumped `Incident::with(['reporter','assignedTo',
// 'guardRelation','clientSite','resolvedBy'])` and returned `reporter`,
// `guard_relation` and `client_site`. Two of those keys collide with real
// columns - `assigned_to` and `resolved_by` are integers on the table - and the
// relation overwrites the column in the merged array, so the field is an object
// wherever the relation is loaded and the raw id wherever it is not. The
// display helpers test for that rather than assuming.
// ===================================================================

/** The five states `config/incidents.php` allows. */
export type IncidentStatus = 'open' | 'in_progress' | 'escalated' | 'resolved' | 'closed';

/** The four severities `config/incidents.php` allows. */
export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';

/** The smallest shape a person is rendered from, wherever one is named. */
export interface IncidentPersonRef {
  id: number;
  name: string;
  employee_id?: string | null;
}

/** One incident comment, as the detail page renders the timeline. */
export interface IncidentCommentRow {
  id: number;
  comment: string;
  is_internal?: boolean;
  created_at?: string | null;
  user?: IncidentPersonRef | null;
}

/**
 * A client site, as the incident picker searches it.
 *
 * The JSON endpoint returns the flat `client_name` rather than a nested client,
 * so a picker labels the site from that field alone.
 */
export interface IncidentSiteOption {
  id: number;
  name: string;
  client_name: string;
}

/** A guard, as the incident picker searches them. */
export interface IncidentGuardOption {
  id: number;
  name: string;
  employee_id?: string | null;
  status?: string | null;
}

/**
 * A user an incident can be assigned to.
 *
 * `IncidentController::assign` validates `assigned_to` against the users table,
 * so the detail page needs candidates to offer; the controller sends the
 * control-room staff it scopes by. The old detail page carried an "Assign to
 * User" button that did nothing - it had no list to offer and no request to
 * send, so the route was unreachable from the UI.
 */
export interface IncidentAssignableUser {
  id: number;
  name: string;
}

/**
 * One incident, as `IncidentController::index` and `::show` serialise it.
 *
 * The relation keys below are the snake_case names Eloquent actually emits, as
 * measured at the top of this file; `incidentDisplay.ts` owns the single reader
 * for each.
 */
export interface IncidentRow {
  id: number;
  title: string;
  type: string;
  severity: string;
  description?: string | null;
  location?: string | null;
  status: string;
  escalation_level: number;
  client_id?: number | null;
  client_site_id?: number | null;
  guard_id?: number | null;

  /** The narrative brief the supervisor workflow captures, when it was written. */
  cause?: string | null;
  action_plan?: string | null;
  escalation_brief?: string | null;
  resolution_summary?: string | null;

  resolved_at?: string | null;
  created_at: string;

  reporter?: IncidentPersonRef | null;

  /**
   * `Incident::assignedTo()`, which Eloquent serialises as `assigned_to` and
   * which therefore overwrites the integer column of the same name. An object
   * where the relation is loaded, the bare id where it is not.
   */
  assigned_to?: IncidentPersonRef | number | null;

  /** `Incident::guardRelation()`, serialised as `guard_relation`. */
  guard_relation?: IncidentPersonRef | null;

  client?: { id?: number; name: string } | null;

  /** `Incident::clientSite()`, serialised as `client_site`. */
  client_site?: { id?: number; name: string } | null;

  /**
   * `Incident::resolvedBy()`, serialised as `resolved_by`, overwriting the
   * integer column of the same name exactly as `assigned_to` does.
   */
  resolved_by?: IncidentPersonRef | number | null;

  comments?: IncidentCommentRow[];
}

/** One paginator link, as Laravel serialises it. */
export interface IncidentPaginatorLink {
  url: string | null;
  label: string;
  active: boolean;
}

/**
 * Laravel's length-aware paginator.
 *
 * The old list read `incidents.data` only and had no pager at all, so page two
 * of a busy incident log was unreachable from the UI. The real fields sit at
 * the top level.
 */
export interface IncidentPaginator {
  data: IncidentRow[];
  current_page: number;
  last_page: number;
  per_page: number;
  from: number | null;
  to: number | null;
  total: number;
  links: IncidentPaginatorLink[];
}

/**
 * The four headline counts the controller computes across the whole table.
 *
 * The old page derived these from `incidents.data` - the twenty rows in front
 * of the operator - so an "Open: 3" tile meant "three open incidents on this
 * page", not three in the log. The controller computes them once, over the
 * whole table, so the tiles report the state of the log regardless of which
 * page or filter the operator is looking at.
 */
export interface IncidentStats {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  high_priority: number;
}

/** The filter values the index round-trips through the query string. */
export interface IncidentServerFilters {
  status: string;
  severity: string;
  search: string;
  mine: boolean;
}

/** The payload `IncidentController::index` renders the list with. */
export interface IncidentIndexPageData {
  incidents: IncidentPaginator;
  incidentMeta: IncidentTaxonomyMeta;
  stats: IncidentStats;
  filters: IncidentServerFilters;
  showAdd: boolean;
}

export type IncidentIndexPageProps = PageProps & IncidentIndexPageData;

/** The payload `IncidentController::show` renders the detail page with. */
export interface IncidentShowPageData {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
  /** The candidates the detail page's assign action offers. */
  assignableUsers: IncidentAssignableUser[];
}

export type IncidentShowPageProps = PageProps & IncidentShowPageData;

/** The payload `IncidentController::edit` renders the edit page with. */
export interface IncidentEditPageData {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
}

export type IncidentEditPageProps = PageProps & IncidentEditPageData;

/** The payload `IncidentController::print` renders the print sheet with. */
export interface IncidentPrintPageData {
  incident: IncidentRow;
}

export type IncidentPrintPageProps = PageProps & IncidentPrintPageData;
