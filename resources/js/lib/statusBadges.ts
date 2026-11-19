// ===================================================================
// Status and severity badge mapping (Supervisor Improvement Plan, Phase 5)
// ===================================================================
// One mapping from a workflow value to a Badge variant, so an incident's
// severity reads the same colour on the list, the detail page and any
// future surface, and a shift's status does too.
// ===================================================================

export type StatusBadgeVariant = 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';

/** Incident severity: critical is the only destructive one. */
export function severityVariant(severity: string): StatusBadgeVariant {
  switch (severity) {
    case 'critical':
      return 'destructive';
    case 'high':
      return 'warning';
    case 'medium':
      return 'secondary';
    case 'low':
      return 'success';
    default:
      return 'default';
  }
}

/** Incident workflow status. */
export function incidentStatusVariant(status: string): StatusBadgeVariant {
  switch (status) {
    case 'open':
      return 'destructive';
    case 'in_progress':
      return 'warning';
    case 'escalated':
      return 'secondary';
    case 'resolved':
    case 'closed':
      return 'success';
    default:
      return 'default';
  }
}

/** Shift lifecycle status. */
export function shiftStatusVariant(status: string): StatusBadgeVariant {
  switch (status) {
    case 'scheduled':
      return 'secondary';
    case 'in_progress':
      return 'warning';
    case 'completed':
      return 'success';
    case 'cancelled':
      return 'destructive';
    default:
      return 'default';
  }
}

/** `in_progress` becomes `In progress` for display. */
export function humaniseWorkflowValue(value?: string | null): string {
  if (!value) {
    return '';
  }

  const spaced = value.replace(/_/g, ' ');

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** `06:00:00` becomes `06:00`. */
export function shortTime(value?: string | null): string {
  return value ? value.slice(0, 5) : '';
}

/** An ISO timestamp as a short local date and time. */
export function formatDateTime(value?: string | null): string {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? '-' : parsed.toLocaleString();
}

/** Site coverage: fully covered is the only healthy state. */
export function coverageVariant(status: 'covered' | 'partial' | 'uncovered'): StatusBadgeVariant {
  switch (status) {
    case 'covered':
      return 'success';
    case 'partial':
      return 'warning';
    default:
      return 'destructive';
  }
}

/** Coverage as a display label - `partial` reads as `Partial coverage`. */
export function coverageLabel(status: 'covered' | 'partial' | 'uncovered'): string {
  switch (status) {
    case 'covered':
      return 'Covered';
    case 'partial':
      return 'Partial';
    default:
      return 'Uncovered';
  }
}

/** A guard's attendance rate, banded the same way everywhere it is shown. */
export function attendanceRateVariant(rate: number): StatusBadgeVariant {
  if (rate >= 95) {
    return 'success';
  }

  return rate >= 80 ? 'warning' : 'destructive';
}

/** A guard's employment status (`guards.status`). */
export function guardStatusVariant(status?: string | null): StatusBadgeVariant {
  switch (status) {
    case 'active':
      return 'success';
    case 'suspended':
      return 'warning';
    case 'dismissed':
    case 'absconded':
      return 'destructive';
    case 'inactive':
      return 'secondary';
    default:
      return 'default';
  }
}

/** A site assignment's type: permanent deployments read as the steady state. */
export function assignmentTypeVariant(type?: string | null): StatusBadgeVariant {
  return type === 'temporary' ? 'warning' : 'success';
}
