// ===================================================================
// Incident domain types (Supervisor Improvement Plan, Phase 1)
// ===================================================================
// The incident taxonomy and media limits live in config/incidents.php
// and reach the frontend as the `incidentMeta` page prop, so the
// dropdowns, the uploader and the server validation all read one
// source. Never hardcode the option lists in a page.
// ===================================================================

/** A single option rendered in a taxonomy dropdown. */
export interface TaxonomyOption {
  value: string;
  label: string;
}

/**
 * The `incidentMeta` shared prop, mirroring config/incidents.php.
 */
export interface IncidentTaxonomyMeta {
  types: string[];
  type_labels: Record<string, string>;
  severities: string[];
  severity_labels: Record<string, string>;
  statuses: string[];
  status_labels: Record<string, string>;
  media: IncidentMediaLimits;
  /** The workflow stages media can be attached to, in display order. */
  stages: IncidentStage[];
}

export interface IncidentMediaLimits {
  disk: string;
  directory: string;
  image: { mimes: string[]; max_kb: number };
  video: { mimes: string[]; max_kb: number };
  max_per_stage: number;
}

export type IncidentStage = 'logged' | 'escalated' | 'resolved';

export type IncidentMediaType = 'image' | 'video';

/** A file attached to an incident, grouped by the stage it was captured at. */
export interface IncidentMedia {
  id: number;
  incident_id: number;
  uploader_id?: number | null;
  stage: IncidentStage;
  type: IncidentMediaType;
  path: string;
  url: string;
  original_name?: string | null;
  mime?: string | null;
  size?: number | null;
  caption?: string | null;
  created_at?: string;
  uploader?: { id: number; name: string } | null;
}

/** A timeline entry on an incident. */
export interface IncidentComment {
  id: number;
  incident_id: number;
  user_id?: number | null;
  comment: string;
  is_internal: boolean;
  created_at: string;
  user?: { id: number; name: string } | null;
}

/** The shared incident record, as written by the supervisor workflow. */
export interface Incident {
  id: number;
  title: string;
  type: string;
  severity: string;
  description?: string | null;
  cause?: string | null;
  action_plan?: string | null;
  escalation_brief?: string | null;
  resolution_summary?: string | null;
  location?: string | null;
  status: string;
  escalation_level: number;
  reporter_id?: number | null;
  assigned_to?: number | null;
  guard_id?: number | null;
  client_id?: number | null;
  client_site_id?: number | null;
  resolved_at?: string | null;
  resolved_by?: number | null;
  logged_at?: string | null;
  created_at: string;
  updated_at?: string;

  reporter?: { id: number; name: string } | null;
  assignedTo?: { id: number; name: string } | null;
  guardRelation?: { id: number; name: string; employee_id?: string } | null;
  client?: { id: number; name: string } | null;
  clientSite?: { id: number; name: string } | null;
  resolvedBy?: { id: number; name: string } | null;

  comments?: IncidentComment[];
  media?: IncidentMedia[];
}

/** Counts shown as StatCards on the supervisor incidents list. */
export interface IncidentCounts {
  open: number;
  in_progress: number;
  escalated: number;
  resolved: number;
}
