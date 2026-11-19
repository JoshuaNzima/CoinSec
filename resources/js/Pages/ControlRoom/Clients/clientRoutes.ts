import { safeRoute } from '@/utils/route';

// ===================================================================
// Clients route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the clients surface posts to, links to or opens in a new tab,
// resolved once. The two pages used to spell this out inline - one named-route lookup for
// the list, the detail, the QR pair and four assignment actions - and two of
// those names (`clients.assign-guard-site`, `clients.unassign-guard`) resolved
// to nothing, so a click threw. Routing them through `safeRoute` means a
// missing route returns '#' rather than throwing and blanking the board
// (core 5.1, design contract 8.11).
// ===================================================================

/**
 * The query the index round-trips through its filters.
 *
 * The index signature is what lets this travel straight into `router.get` -
 * Inertia types its payload as `Record<string, FormDataConvertible>`, and a
 * plain interface has no index signature to satisfy it.
 */
export interface ClientIndexQuery {
  search?: string;
  status?: string;
  [key: string]: string | undefined;
}

/** How the printable QR sheet is laid out. */
export type ClientQrLayout = 'portrait' | 'landscape';

/** Every route the clients surface reads, posts to or opens. */
export const clientRoutes = {
  /** The list itself. Query values are appended by the caller's `router.get`. */
  index: (): string => safeRoute('control-room.clients'),

  /** One client's detail page. */
  show: (clientId: number): string => safeRoute('control-room.clients.show', clientId),

  /** Assign a guard to one of the client's sites. */
  assignGuard: (clientId: number): string => safeRoute('control-room.clients.assign-guard', clientId),

  /** End one guard's assignment to a site under the client. */
  unassignGuard: (clientId: number, assignmentId: number): string =>
    safeRoute('control-room.clients.unassign-guard', { client: clientId, assignment: assignmentId }),

  /** Set the client's supervising user. */
  assignSupervisor: (clientId: number): string => safeRoute('control-room.clients.assign-supervisor', clientId),

  /** Clear the client's supervising user. */
  unassignSupervisor: (clientId: number): string => safeRoute('control-room.clients.unassign-supervisor', clientId),

  /** A site's QR PNG, shown in the view dialog and downloaded from it. */
  siteQr: (siteId: number): string => safeRoute('control-room.clients.sites.qr', siteId),

  /**
   * The printable QR sheet for a site. The layout travels as a query string, so
   * a route that fails to resolve returns a bare '#' rather than '#' with a
   * query glued on - the caller then opens the current page, not a broken one.
   */
  siteQrPrint: (siteId: number, layout: ClientQrLayout = 'portrait'): string => {
    const base = safeRoute('control-room.clients.sites.qr-print', siteId);
    if (base === '#') return base;
    return `${base}?layout=${layout}`;
  },
} as const;
