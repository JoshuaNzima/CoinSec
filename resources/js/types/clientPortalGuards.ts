// ===================================================================
// Client Portal — "My Guards" prop types
// ===================================================================
// Mirrors the payload `Client\PortalController::guards()` sends.
//
// The client portal deliberately exposes assigned permanent guards and
// relievers only. There is no shift, roster or schedule field in any shape
// below, by design.
// ===================================================================

/** A guard as the client portal presents them. Never carries shift data. */
export interface PortalGuard {
  id: number;
  name: string;
  employee_id: string | null;
  phone: string | null;
  position: string | null;
  /** The guard's client-visible classification. */
  guard_type: 'permanent' | 'reliever';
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
  totals: PortalGuardsTotals;
}
