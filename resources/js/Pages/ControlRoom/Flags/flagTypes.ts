import type { PageProps } from '@/types';

// ===================================================================
// Flags cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\FlagController` actually returns. The
// pages used to declare a loose `Flag` type inline and read their props through
// casts, so the list and the detail view could disagree about what a flag is.
// Declaring them once here is what lets both pages drop the cast for a typed
// `usePage<FlagPageProps>()` (core 1.1, design contract 8.9).
// ===================================================================

/** The four states `Flag::STATUSES` allows. */
export type FlagStatus = 'pending_review' | 'under_review' | 'resolved' | 'dismissed';

/** A user, as a flag's reporter/reviewer names them. */
export interface FlagUserRef {
  id: number;
  name: string;
}

/**
 * The guard or user a flag is attached to.
 *
 * `flaggable_type` is a polymorphic column that holds one of several historical
 * spellings (`guard`, `Guard`, `App\Models\Guards\Guard`), so nothing about the
 * row's own typing can tell the two apart - only `flagTypeLabel` can.
 */
export interface FlagTarget {
  id: number;
  name?: string | null;
}

/** One flag, as `FlagController::index` and `::show` serialise it. */
export interface FlagRow {
  id: number;
  status: FlagStatus;
  reason: string;
  details?: string | null;
  flaggable_type?: string | null;
  flaggable?: FlagTarget | null;
  reporter?: FlagUserRef | null;
  reviewer?: FlagUserRef | null;
  review_notes?: string | null;
  review_date?: string | null;
  created_at: string;
}

/** The four headline counts the index computes from the whole table. */
export interface FlagStats {
  total: number;
  pending_review: number;
  under_review: number;
  resolved: number;
}

/** One paginator link, as Laravel serialises it. */
export interface FlagPaginatorLink {
  url: string | null;
  label: string;
  active: boolean;
}

/**
 * Laravel's length-aware paginator.
 *
 * The old page read `flags.meta.current_page` / `.last_page` - a shape Laravel
 * does not send - so the pager never rendered and, when it did, reported the
 * page length as the total. The real fields sit at the top level.
 */
export interface FlagPaginator {
  data: FlagRow[];
  current_page: number;
  last_page: number;
  per_page: number;
  from: number | null;
  to: number | null;
  total: number;
  links: FlagPaginatorLink[];
}

/** The filter values the index round-trips through the query string. */
export interface FlagServerFilters {
  status: string;
  type: string;
}

/** The payload `FlagController::index` renders the list with. */
export interface FlagIndexPageData {
  flags: FlagPaginator;
  guards: Array<{ id: number; name: string }>;
  statuses: FlagStatus[];
  canReview: boolean;
  stats: FlagStats;
  filters: FlagServerFilters;
}

export type FlagIndexPageProps = PageProps & FlagIndexPageData;

/** The payload `FlagController::show` renders the detail page with. */
export interface FlagShowPageData {
  flag: FlagRow;
  canReview: boolean;
}

export type FlagShowPageProps = PageProps & FlagShowPageData;

/** The create form's payload: the two type keys are strings, not numbers. */
export interface FlagFormValues {
  flaggable_type: string;
  flaggable_id: string;
  flaggable_ids: string[];
  reason: string;
  details: string;
}

/** The review form's payload. */
export interface FlagReviewValues {
  status: FlagStatus;
  review_notes: string;
}

/** The create form's starting values, so the dialog starts from one definition. */
export const EMPTY_FLAG_FORM: FlagFormValues = {
  flaggable_type: 'guard',
  flaggable_id: '',
  flaggable_ids: [],
  reason: '',
  details: '',
};

/** The two flaggable kinds the create form offers. */
export const FLAG_TARGET_TYPES: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'guard', label: 'Guard' },
  { value: 'user', label: 'User' },
];
