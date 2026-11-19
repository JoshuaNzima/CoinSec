// ===================================================================
// Incident taxonomy helpers (Supervisor Improvement Plan, Phase 1)
// ===================================================================
// Every incident dropdown in the app renders from the `incidentMeta`
// page prop, which is config/incidents.php verbatim. These helpers
// turn that payload into render-ready option lists and display labels
// so no page has to hardcode a type, severity or status list.
// ===================================================================

import type { IncidentTaxonomyMeta, TaxonomyOption } from '@/types/incidents';

/**
 * Turn a list of values plus its label map into dropdown options,
 * skipping any value that has no label.
 */
export function taxonomyOptions(
  values: string[] | undefined,
  labels: Record<string, string> | undefined,
): TaxonomyOption[] {
  if (!values || !labels) {
    return [];
  }

  return values.filter((value) => typeof labels[value] === 'string').map((value) => ({ value, label: labels[value] }));
}

export function typeOptions(meta: IncidentTaxonomyMeta): TaxonomyOption[] {
  return taxonomyOptions(meta.types, meta.type_labels);
}

export function severityOptions(meta: IncidentTaxonomyMeta): TaxonomyOption[] {
  return taxonomyOptions(meta.severities, meta.severity_labels);
}

export function statusOptions(meta: IncidentTaxonomyMeta): TaxonomyOption[] {
  return taxonomyOptions(meta.statuses, meta.status_labels);
}

/**
 * Title-case a raw taxonomy value, so a record written before the
 * config existed still renders as something readable.
 */
export function humaniseIncidentValue(value?: string | null): string {
  if (!value) {
    return '';
  }

  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Display label for a taxonomy value, preferring the configured label
 * and falling back to a humanised form of the raw value.
 */
export function incidentLabel(labels: Record<string, string> | undefined, value?: string | null): string {
  if (!value) {
    return '';
  }

  return labels?.[value] ?? humaniseIncidentValue(value);
}

export function typeLabel(meta: IncidentTaxonomyMeta, value?: string | null): string {
  return incidentLabel(meta.type_labels, value);
}

export function severityLabel(meta: IncidentTaxonomyMeta, value?: string | null): string {
  return incidentLabel(meta.severity_labels, value);
}

export function statusLabel(meta: IncidentTaxonomyMeta, value?: string | null): string {
  return incidentLabel(meta.status_labels, value);
}
