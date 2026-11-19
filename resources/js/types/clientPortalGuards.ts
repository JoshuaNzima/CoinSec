// ===================================================================
// Client Portal — "My Guards" prop types
// ===================================================================
// Mirrors the payload `Client\PortalController::guards()` sends.
//
// The client portal deliberately exposes *who* protects each site and
// *who* can relieve or stand in — never *when* anyone works. There is no
// shift, roster or schedule field in any shape below, by design.
// ===================================================================

/** A guard as the client portal presents them. Never carries shift data. */
export interface PortalGuard {
  id: number;
  name: string;
  employee_id: string | null;
  phone: string | null;
  position: string | null;
  /** `permanent` | `reliever` | `standby` — the guard's own classification. */
  guard_type: string;
  /** Present on assigned guards only: how the assignment was made. */
  assignment_type?: string | null;
  /** Present on assigned guards only: ISO date the assignment began. */
  assigned_since?: string | null;
}

/** One protected site plus the guards covering it. */
export interface PortalGuardsSite {
  id: number;
  name: string;
  address: string | null;
  status: string;
  /** How many guards the site is contracted to have. */
  required_guards: number;
  assigned_guards: PortalGuard[];
  relievers: PortalGuard[];
}

/** Headline counts for the page. */
export interface PortalGuardsTotals {
  sites: number;
  assigned: number;
  relievers: number;
  standby: number;
}

/** The full prop bag for `Pages/Client/Guards`. */
export interface ClientGuardsPageProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
  } | null;
  sites: PortalGuardsSite[];
  standbyGuards: PortalGuard[];
  totals: PortalGuardsTotals;
}
