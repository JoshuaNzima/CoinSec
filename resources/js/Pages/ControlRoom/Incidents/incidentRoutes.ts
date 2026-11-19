import { safeRoute } from '@/utils/route';

// ===================================================================
// Incidents route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the incident surface links to, posts to or searches through,
// resolved once. The five pages used to spell twenty raw `route` calls out
// inline between them - the second-largest routing concentration left in the
// module - which is how a renamed route became a runtime 500 rather than a
// dead link. Routing them through `safeRoute` means a missing route returns
// '#' instead of throwing and blanking the board (core 5.1, contract 8.11).
//
// `clients.sites.json` and `guards.search` are the two JSON endpoints the site
// picker and the guard picker read; they are shared by the create dialog, the
// edit dialog and the edit page, so they live here rather than in three
// identical string literals.
// ===================================================================

export const incidentRoutes = {
  /** The list itself. Query values are appended by the caller's `router.get`. */
  index: (): string => safeRoute('control-room.incidents.index'),

  /** Create an incident. */
  store: (): string => safeRoute('control-room.incidents.store'),

  /** One incident's detail page. */
  show: (incidentId: number): string => safeRoute('control-room.incidents.show', incidentId),

  /** The standalone edit page. */
  edit: (incidentId: number): string => safeRoute('control-room.incidents.edit', incidentId),

  /** Save an edit. */
  update: (incidentId: number): string => safeRoute('control-room.incidents.update', incidentId),

  /** Delete an incident. */
  destroy: (incidentId: number): string => safeRoute('control-room.incidents.destroy', incidentId),

  /** Raise an incident's escalation level. */
  escalate: (incidentId: number): string => safeRoute('control-room.incidents.escalate', incidentId),

  /** Close an incident out as resolved. */
  resolve: (incidentId: number): string => safeRoute('control-room.incidents.resolve', incidentId),

  /** Assign an incident to a user. */
  assign: (incidentId: number): string => safeRoute('control-room.incidents.assign', incidentId),

  /** The printable sheet, opened in a new tab. */
  print: (incidentId: number): string => safeRoute('control-room.incidents.print', incidentId),

  /** The generated PDF, opened in a new tab. */
  pdf: (incidentId: number): string => safeRoute('control-room.incidents.pdf', incidentId),

  /** The JSON list of active client sites behind the site picker. */
  sitesJson: (): string => safeRoute('control-room.clients.sites.json'),

  /** The JSON guard search behind the guard picker. */
  guardsSearch: (): string => safeRoute('control-room.guards.search'),
} as const;
