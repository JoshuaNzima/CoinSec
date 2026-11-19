/**
 * Shared types for the Business Development module.
 *
 * The module's pages read the Laravel paginator, which serialises flat -
 * `current_page`, `data`, `last_page`, `links`, `per_page`, `total` - with no
 * `meta` key. The shape is spelled out here rather than guessed at the call
 * site, which is what previously left the contracts page reading `meta` and
 * `links` off an `any`.
 *
 * The dashboard carried the same defect: its pagination guard asked for
 * `events.meta.last_page`, a key a Laravel paginator never sends, so the guard
 * read `undefined` and the controls never rendered on a list longer than one
 * page. Reading the flat fields above is the fix.
 */

/** One row of the contracts table. Mirrors `ContractController@index`. */
export interface ContractRow {
  id: number;
  client_id: number | null;
  client_name: string | null;
  title: string;
  value: number | string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  renewal_date: string | null;
  contact_person: string | null;
  contact_email: string | null;
  terms: string | null;
}

/** A client a contract can be attached to. */
export interface ClientOption {
  id: number;
  name: string;
}

/** The active contract filters, echoed back by the controller. */
export interface ContractFilters {
  status: string | null;
  search: string | null;
}

/** The four summary tiles above the contracts list. */
export interface ContractSummary {
  total: number;
  active: number;
  expired: number;
  draft: number;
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

// ===================================================================
// Events
// ===================================================================

/** One row of the events list. Mirrors `BusinessDevEventController@showJson`. */
export interface EventRow {
  id: number;
  client_id: number;
  title: string;
  /** ISO 8601 - the model casts `event_date` to a date. */
  event_date: string;
  /** `HH:MM:SS` from the database, or null. */
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  category: string;
  billing_type: string;
  /** `decimal:2` cast, so the API sends a string such as `"150000.00"`. */
  rate: number | string | null;
  quantity: number;
  expected_amount: number | string | null;
  status: string;
  k9_units: number | null;
  notes: string | null;
  /** Loaded by the list and the JSON endpoint, absent on a bare store payload. */
  client?: ClientOption;
}

/** The KPI payload `BusinessDevController@index` builds. */
export interface EventSummary {
  upcoming_events: number;
  /** Summed from a `decimal:2` column, so the API may send a string. */
  month_event_revenue: number | string;
  k9_events_month: number;
  k9_units_month: number;
  active_clients_with_events: number;
  /** Every client on the books, so the "with events" figure has a denominator. */
  total_clients: number;
  active_sites: number;
  contracts_active: number;
  contracts_draft: number;
  contracts_expired: number;
}

/**
 * The event form's fields. Every value is a string because that is what a
 * native input and `Select` hold; the dialog converts to numbers on submit, so
 * an empty number field never posts `NaN`.
 */
export interface EventFormFields {
  client_id: string;
  title: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  category: string;
  billing_type: string;
  rate: string;
  quantity: string;
  status: string;
  k9_units: string;
  notes: string;
}

/** The invoice dialog's fields. Mirrors `BusinessDevEventController@createInvoice`. */
export interface EventInvoiceFields {
  billing_mode: string;
  invoice_date: string;
  due_date: string;
  tax_percentage: string;
  tax_amount: string;
  discount_amount: string;
  billing_year: string;
  billing_month: string;
}
// ===================================================================
// Operations
// ===================================================================

/** One row of the Ops page's site lookup. Mirrors `ClientController@sitesJson`. */
export interface SiteLookupResult {
  id: number;
  name: string;
  /** The owning client's name, or null when the controller could not resolve it. */
  client_name: string | null;
}

/**
 * `BusinessDevController@ops`. Deliberately the same `summary` shape the
 * dashboard receives, because both actions read the one `summary()` helper -
 * a second KPI interface here is how the two screens would drift apart.
 */
export interface BusinessDevOpsProps {
  summary: EventSummary;
}
