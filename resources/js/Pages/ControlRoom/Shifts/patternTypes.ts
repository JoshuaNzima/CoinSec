// ===================================================================
// Standing shift pattern types
// ===================================================================
// One interface per shape `GuardShiftPatternController` returns, mirroring the
// `Pages/ControlRoom/types.ts` convention: declared once so the page, its form
// dialog and its availability preview cannot drift apart.
// ===================================================================

/** One standing pattern, as the controller's `patternPayload` shapes it. */
export interface ShiftPatternRow {
  id: number;
  guard_id: number;
  guard_name: string | null;
  guard_type: string | null;
  zone_id: number | null;
  default_off_day: number | null;
  rota_template_id: number | null;
  schedule_shift_id: number | null;
  shift_name: string | null;
  shift_start: string | null;
  shift_end: string | null;
  client_site_id: number | null;
  site_name: string | null;
  shift_type: string;
  effective_from: string | null;
  effective_to: string | null;
  is_active: boolean;
  notes: string | null;
}

/** A guard the pattern form can target. */
export interface PatternGuardOption {
  id: number;
  name: string;
  employee_id?: string | null;
  guard_type?: string | null;
  zone_id?: number | null;
  default_off_day?: number | null;
  rota_template_id?: number | null;
}

/** A reusable shift template - the source of a pattern's working times. */
export interface PatternShiftTemplateOption {
  id: number;
  name: string;
  shift_type: string;
  start_time: string | null;
  end_time: string | null;
}

/** A site a pattern may pin. */
export interface PatternSiteOption {
  id: number;
  name: string;
}

/** A reliever's saved list of sites for relief assignments. */
export interface PatternReliefBundle {
  id: number;
  name: string;
  reliever_guard_id: number;
  reliever_name: string | null;
  shift_time: PatternShiftTemplateOption | null;
  sites: PatternSiteOption[];
}

/** A zone, as the filter bar lists them. */
export interface PatternZoneOption {
  id: number;
  name: string;
}

/** A rota template and the weekdays it marks as off. */
export interface PatternRotaTemplateOption {
  id: number;
  name: string;
  off_weekdays: number[];
}

/** The filter values the page round-trips through the query string. */
export interface PatternServerFilters {
  zone_id?: number | null;
  search?: string | null;
}

/** One day's availability verdict, as `RotaResolver` reports it. */
export interface PatternAvailabilityDay {
  date: string;
  is_off: boolean;
  reason: string;
  intent?: string | null;
}

/** The availability endpoint's payload, keyed by guard id. */
export interface PatternAvailabilityResponse {
  success: boolean;
  start: string;
  end: string;
  days: string[];
  statuses: Record<string, PatternAvailabilityDay[]>;
}

/** A guard named in a materialisation report's exception lists. */
export interface PatternReportGuard {
  id: number;
  name: string;
}

/** What one materialisation run did, as `ShiftGenerationReport::toArray` sends it. */
export interface PatternMaterialiseReport {
  from: string;
  to: string;
  guards_considered: number;
  created: number;
  skipped_existing: number;
  skipped_off_day: number;
  skipped_no_site: number;
  skipped_overlap: number;
  skipped_locked: number;
  patternless_guards: PatternReportGuard[];
  timeless_pattern_guards: PatternReportGuard[];
  unassigned_guards: PatternReportGuard[];
  summary: string;
}

/** The create/edit pattern form's payload. */
export interface PatternFormData {
  guard_id: number | '';
  schedule_shift_id: number | '';
  client_site_id: number | '';
  default_off_day: number | '';
  shift_type: string;
  effective_from: string;
  effective_to: string;
  is_active: boolean;
  notes: string;
}

/** The materialise dialog's payload. */
export interface MaterialiseFormData {
  from: string;
  to: string;
  zone_id: number | '';
  dry_run: boolean;
}
