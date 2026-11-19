/**
 * Shared types for the K9 unit module.
 *
 * One interface per controller payload, mirroring the backend that renders it.
 * The Laravel paginator serialises flat - `current_page`, `data`, `last_page`,
 * `links`, `per_page`, `total` - and carries no `meta` key, so the shape is
 * spelled out here rather than guessed at the call site.
 */

/** One certification a dog holds. Mirrors `K9DogController@toRow`. */
export interface DogCertification {
  id: number;
  name: string;
  issued_at: string | null;
  expires_at: string | null;
  notes: string | null;
}

/** One row of the dog roster. */
export interface DogRow {
  id: number;
  name: string;
  breed: string | null;
  registration_number: string | null;
  sex: string | null;
  status: string;
  handler_id: number | null;
  handler: string | null;
  dob: string | null;
  joined_at: string | null;
  notes: string | null;
  certifications: DogCertification[];
}

/** One row of the handler roster. */
export interface HandlerRow {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  rank: string | null;
  status: string;
  joined_at: string | null;
  notes: string | null;
  dogs_count: number;
}

/** One row of the deployment log. */
export interface DeploymentRow {
  id: number;
  dog_id: number | null;
  dog: string | null;
  handler_id: number | null;
  handler: string | null;
  client_site_id: number | null;
  client_event_id: number | null;
  place: string | null;
  location: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: string;
  notes: string | null;
}

/** A selectable named record (dog, handler, site, event). */
export interface NamedOption {
  id: number;
  name?: string;
  title?: string;
}

/** The dog roster's summary tiles. */
export interface DogSummary {
  total: number;
  active: number;
  on_patrol: number;
  unassigned: number;
  certifications_expiring: number;
}

/** The handler roster's summary tiles. */
export interface HandlerSummary {
  total: number;
  active: number;
  on_leave: number;
  inactive: number;
}

/** The deployment log's summary tiles. */
export interface DeploymentSummary {
  total: number;
  planned: number;
  active: number;
  this_month: number;
}

/** The K9 dashboard's KPI payload. */
export interface K9Stats {
  dogs_total: number;
  dogs_active: number;
  dogs_on_patrol: number;
  handlers_total: number;
  handlers_active: number;
  deployments_month: number;
  deployments_active: number;
  certifications_expiring: number;
  certifications_expired: number;
}

/** One row of the dashboard's "coming up" list. */
export interface UpcomingDeployment {
  id: number;
  place: string | null;
  dog: string | null;
  handler: string | null;
  starts_at: string | null;
  status: string;
}

/** One row of the dashboard's "lapsing soon" list. */
export interface ExpiringCertification {
  id: number;
  dog_id: number;
  dog: string | null;
  name: string;
  expires_at: string | null;
  days_left: number | null;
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
