import type { PageProps } from '@/types';

// ===================================================================
// Downs page prop types (master Wave 2.5)
// ===================================================================
// `Pages/Downs/Index.tsx` is rendered by four controllers, each in a
// different `mode`. These interfaces mirror the payloads those controllers
// send. Keep them in step with the controllers when a payload changes.
// ===================================================================

/** The four surfaces the unified Downs page can render. */
export type DownsMode = 'admin' | 'control-room' | 'zone-commander' | 'hr';

/** A down's lifecycle position. */
export type DownStatus = 'open' | 'escalated' | 'resolved' | 'absconding';

/** What kind of coverage failure a down records. */
export type DownType = 'guard_absent' | 'site_unmanned' | 'other';

/**
 * One down, as any of the three controllers serialises it.
 *
 * `guard_relation` is the Eloquent relation name Control Room and Zone
 * Commander send; `guard` is the aliased shape Admin sends. A row carries one
 * or the other, never both.
 */
export interface Down {
  id: number;
  title: string;
  type: DownType;
  status: DownStatus;
  description?: string;
  escalation_level: number;
  created_at: string;
  reporter?: { id: number; name: string };
  client?: { id: number; name: string };
  client_site?: { id: number; name: string; client_name?: string };
  guard_relation?: { id: number; name: string; employee_id?: string; status?: string };
  guard?: { id: number; name: string; employee_id: string };
}

/** A guard option for the zone commander's picker and the cover picker. */
export interface DownsGuardOption {
  id: number;
  name: string;
  employee_id: string;
  site_id: number | null;
  site_name: string;
  client_name: string;
}

/** One result of a site search, whichever endpoint served it. */
export interface SiteResult {
  id: number;
  name: string;
  client_name: string;
}

/** One result of a guard search, whichever endpoint served it. */
export interface GuardResult {
  id: number;
  name: string;
  employee_id?: string;
}

/** The page's counters, where the controller computes them. */
export interface DownsStats {
  open: number;
  escalated: number;
  resolved: number;
  absconding?: number;
}

/** One entry of a Laravel paginator's `links` array. */
export interface PaginatorLink {
  url: string | null;
  label: string;
  active: boolean;
}

/**
 * Laravel `LengthAwarePaginator` as Inertia serialises it.
 *
 * Its keys are top-level - there is no nested `meta` object.
 */
export interface Paginator<T> {
  data: T[];
  links: PaginatorLink[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/** One row of `guard.assignments` in the guard-details dialog. */
export interface GuardAssignment {
  id: number;
  start_date?: string | null;
  end_date?: string | null;
  is_active?: boolean;
  site?: {
    name?: string;
    client?: { name?: string } | null;
  } | null;
}

/** The JSON returned by the guard-details endpoint. */
export interface GuardDetails {
  id?: number;
  name?: string;
  employee_id?: string;
  phone?: string | null;
  status?: string | null;
  assignments?: GuardAssignment[];
  error?: string;
}

/** The payload `Downs/Index` receives, whatever controller rendered it. */
export interface DownsPageProps extends PageProps {
  /**
   * Control Room and HR render a paginator; Zone Commander and Admin render a
   * plain array. The page normalises both shapes before use.
   */
  downs?: Down[] | Paginator<Down>;
  stats?: DownsStats;
  /** Zone Commander and Control Room modes. */
  guards?: DownsGuardOption[];
  mode: DownsMode;
}
