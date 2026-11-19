import type { IncidentPersonRef, IncidentRow } from './incidentTypes';

// ===================================================================
// Incidents presentation helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The colour maps, the relation readers and the date formats the four pages
// share. The old bodies re-declared the severity map and the status map in
// both the list and the detail page - byte-identical switch statements, four
// copies in total - which is exactly how two views of one record fall out of
// step. One definition, every page reads it.
//
// The relation readers exist because two of the payload's keys are ambiguous.
// `assigned_to` and `resolved_by` are integer columns on the table, and
// Eloquent also emits the `assignedTo` / `resolvedBy` relations under those
// same snake_cased names - so the key holds an object wherever the relation is
// loaded and a bare id wherever it is not (measured 2026-10-09). The types
// carry both, and each reader tests rather than assumes, which is what stops an
// unloaded relation rendering as a name of "undefined".
// ===================================================================

/** The neutral badge classes an unknown severity or status falls back to. */
const NEUTRAL_BADGE = 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';

/** Badge classes per severity, every one carrying its `dark:` twin. */
const SEVERITY_CLASSES: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  low: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
};

/** Badge classes per status, every one carrying its `dark:` twin. */
const STATUS_CLASSES: Record<string, string> = {
  open: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
  in_progress: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  escalated: 'bg-coin-100 text-coin-900 dark:bg-coin-900/30 dark:text-coin-200',
  resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
  closed: NEUTRAL_BADGE,
};

/** Badge classes for a severity that are readable in both themes. */
export function incidentSeverityClasses(severity: string | null | undefined): string {
  if (!severity) return NEUTRAL_BADGE;
  return SEVERITY_CLASSES[severity] ?? NEUTRAL_BADGE;
}

/** Badge classes for a status that are readable in both themes. */
export function incidentStatusClasses(status: string | null | undefined): string {
  if (!status) return NEUTRAL_BADGE;
  return STATUS_CLASSES[status] ?? NEUTRAL_BADGE;
}

/** Whether an incident is finished, so its escalate/resolve actions are hidden. */
export function incidentIsClosed(incident: IncidentRow): boolean {
  return incident.status === 'resolved' || incident.status === 'closed';
}

/**
 * The name out of a field that is an object when its relation was loaded and a
 * bare id when it was not, so an unloaded relation never renders as a name.
 */
function personName(value: IncidentPersonRef | number | null | undefined): string | null {
  if (!value || typeof value !== 'object') return null;
  return value.name || null;
}

/** The reporter's name, or the literal fallback the detail view shows. */
export function incidentReporterName(incident: IncidentRow): string {
  return incident.reporter?.name || 'Unknown';
}

/** Who the incident is assigned to, or `'Unassigned'`. */
export function incidentAssignedName(incident: IncidentRow): string {
  return personName(incident.assigned_to) || 'Unassigned';
}

/** The guard linked to the incident, or `'N/A'`. */
export function incidentGuardName(incident: IncidentRow): string {
  return incident.guard_relation?.name || 'N/A';
}

/** The guard's employee id, when the payload carried one. */
export function incidentGuardEmployeeId(incident: IncidentRow): string | null {
  return incident.guard_relation?.employee_id || null;
}

/** The client the incident is linked to, or `'N/A'`. */
export function incidentClientName(incident: IncidentRow): string {
  return incident.client?.name || 'N/A';
}

/** The site the incident is linked to, or `'N/A'`. */
export function incidentSiteName(incident: IncidentRow): string {
  return incident.client_site?.name || 'N/A';
}

/**
 * The label the site picker shows for a site the incident already has, in the
 * same `Client \u2022 Site` shape a fresh search result produces, or `''` when
 * the incident is linked to no site. This is what an edit form opens with.
 */
export function incidentSiteLabel(incident: IncidentRow): string {
  const site = incident.client_site?.name;
  if (!site) return '';
  const client = incident.client?.name;
  return client ? `${client} \u2022 ${site}` : site;
}

/** Who resolved the incident, or the literal fallback the detail view shows. */
export function incidentResolvedByName(incident: IncidentRow): string {
  return personName(incident.resolved_by) || 'Unknown';
}

/** A short, locale-formatted date, or an em dash when the column is empty. */
export function formatIncidentDate(value: string | null | undefined): string {
  if (!value) return '\u2014';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '\u2014';
  return date.toLocaleDateString();
}

/** A locale-formatted date and time, or an em dash when the column is empty. */
export function formatIncidentDateTime(value: string | null | undefined): string {
  if (!value) return '\u2014';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '\u2014';
  return date.toLocaleString();
}

/** The pager's `from`/`to`/`total` with numbers rather than nulls. */
export function incidentPageRange(paginator: {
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
