/**
 * Shared types for the Marketing module (design contract section 9: one
 * interface per surface, mirroring the controller that renders it).
 *
 * The Laravel paginator serialises flat - `current_page`, `data`, `last_page`,
 * `links`, `per_page`, `total` - and carries no `meta` key, so the shape is
 * spelled out here rather than guessed at the call site.
 */

/** The funnel stages, in pipeline order. Mirrors `Lead::STATUSES`. */
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';

/** One row of the leads table / one card in the pipeline board. */
export interface LeadRow {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  status: string;
  score: number | null;
  assigned: string | null;
  campaign: string | null;
  campaign_id: number | null;
  notes: string | null;
  converted_client_id: number | null;
  converted_at: string | null;
  created_at: string | null;
}

/** The five summary tiles above the leads list. */
export interface LeadSummary {
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  converted: number;
}

/** The active filter values, echoed back by the controller. */
export interface LeadFilters {
  status: string;
  source: string;
  search: string;
}

/** A campaign a lead can be attributed to. */
export interface CampaignOption {
  id: number;
  name: string;
}

/** One entry of Laravel's `links` array. */
export interface PaginationLink {
  url: string | null;
  label: string;
  page: number | null;
  active: boolean;
}

/** Laravel's flat `LengthAwarePaginator` payload. */
export interface Paginated<T> {
  current_page: number;
  data: T[];
  from: number | null;
  last_page: number;
  links: PaginationLink[];
  per_page: number;
  to: number | null;
  total: number;
}

/** A `marketing_campaigns` row, as the overview and its dialog use it. */
export interface Campaign {
  id: number;
  name: string;
  channel: string | null;
  budget: number | string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  target_audience: string | null;
  objective: string | null;
  notes: string | null;
  created_at?: string;
}

/** One `SUM(budget) GROUP BY channel` row. */
export interface ChannelTotal {
  channel: string | null;
  count: number;
  budget: number;
}

/** The overview KPI payload. */
export interface CampaignSummary {
  total_campaigns: number;
  active_campaigns: number;
  planned_campaigns: number;
  completed_campaigns: number;
  total_budget: number;
}

/** A single-value `GROUP BY` row used by the analytics tables. */
export interface GroupCountRow {
  status?: string;
  source?: string;
  count: number;
}

/** A lead source with the conversion rate it earns. */
export interface SourceConversionRow {
  source: string;
  total: number;
  converted: number;
  conversion_rate: number;
}

/** One `YYYY-MM` spend bucket. */
export interface BudgetMonthRow {
  ym: string;
  total: number;
}
