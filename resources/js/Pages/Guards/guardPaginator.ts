// ===================================================================
// Guards page paginator boundary
// ===================================================================
// `Guards/Index` is rendered by more than one controller, and they do not
// all send the same shape: the directory and supervisor controllers paginate
// (`{ data, current_page, ... }`) while the guard-role dashboard sends a bare
// array. The page needs one shape, so the boundary is normalised here rather
// than defended for at every call site.
//
// Laravel serialises `LengthAwarePaginator` to top-level keys - there is no
// `meta` wrapper - which is why the page reads `current_page` / `last_page`
// directly, exactly as `Pages/Supervisor/Shifts/Index.tsx` does.
// ===================================================================

import type { GuardRow } from '@/types/guards';
import type { Paginated } from '@/types/supervisor';

export type GuardsPaginator = Paginated<GuardRow>;

/**
 * Coerce whatever the controller sent into a paginator.
 *
 * A bare array becomes a single full page of that length, so a list that
 * genuinely has no paging still renders rather than disappearing.
 */
export function toGuardsPaginator(payload: GuardsPaginator | GuardRow[] | null | undefined): GuardsPaginator {
  if (Array.isArray(payload)) {
    return {
      data: payload,
      current_page: 1,
      last_page: 1,
      per_page: payload.length || 1,
      total: payload.length,
      from: payload.length > 0 ? 1 : null,
      to: payload.length > 0 ? payload.length : null,
    };
  }

  if (payload && Array.isArray(payload.data)) {
    return payload;
  }

  return { data: [], current_page: 1, last_page: 1, per_page: 1, total: 0, from: null, to: null };
}

/**
 * The query string `Pagination` should carry to the next page.
 *
 * Empty values are dropped so the URL only advertises the filters that are
 * actually applied - which is what design contract rule 6.3.3 asks for.
 */
export function toGuardQuery(filters: {
  search: string;
  status: string;
  guard_type: string;
  on_duty: boolean;
  sort: string;
  dir: string;
  per_page: number;
  zone_id?: string;
  client_id?: string;
  supervisor_id?: string;
  grade_id?: string;
  profile_status?: string;
  view?: string;
}): Record<string, string | number> {
  const query: Record<string, string | number> = {};

  if (filters.search.trim() !== '') query.search = filters.search.trim();
  if (filters.status !== '') query.status = filters.status;
  if (filters.guard_type !== '') query.guard_type = filters.guard_type;
  if (filters.on_duty) query.on_duty = 1;
  if (filters.zone_id) query.zone_id = filters.zone_id;
  if (filters.client_id) query.client_id = filters.client_id;
  if (filters.supervisor_id) query.supervisor_id = filters.supervisor_id;
  if (filters.grade_id) query.grade_id = filters.grade_id;
  if (filters.profile_status) query.profile_status = filters.profile_status;
  if (filters.view) query.view = filters.view;

  query.sort = filters.sort;
  query.dir = filters.dir;
  query.per_page = filters.per_page;

  return query;
}
