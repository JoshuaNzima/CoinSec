import { safeRoute } from '@/utils/route';

// ===================================================================
// Monitoring route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the live-monitoring surface reads, fetches or links to,
// resolved once. The page used to spell the two JSON endpoints out inline and
// the four quick-action links through the named-route helper inside `window.location`
// assignments, which is how the map's refresh endpoint and the site drilldown
// could drift from the routes they mirror. Naming them here means a rename
// touches one line, and routing every call through `safeRoute` means a missing
// route returns '#' instead of throwing and blanking the board
// (core-system plan 5.1, design contract 8.11).
// ===================================================================

/** Every route the Monitoring surface links to, fetches or posts to. */
export const monitoringRoutes = {
  /** The page itself. */
  index: (): string => safeRoute('control-room.monitoring'),

  /**
   * The JSON snapshot the board polls.
   *
   * The window travels as a query string, so a route that fails to resolve
   * returns a bare '#' rather than '#' with a query glued on - the caller's
   * `fetch` then fails cleanly instead of requesting the current page.
   */
  data: (range?: string): string => {
    const base = safeRoute('control-room.monitoring.data');
    if (base === '#' || !range) return base;
    return `${base}?range=${encodeURIComponent(range)}`;
  },

  /** The per-site drilldown JSON. */
  site: (siteId: number): string => safeRoute('control-room.monitoring.site', siteId),

  /** Quick actions. */
  cameras: (): string => safeRoute('control-room.cameras.index'),
  flags: (): string => safeRoute('control-room.flags.index'),
  tickets: (): string => safeRoute('control-room.tickets.create'),
  reports: (): string => safeRoute('control-room.reports'),
} as const;

/** The time windows the board offers, and the label each is shown under. */
export const MONITORING_RANGES = [
  { key: '15m', label: 'Last 15m' },
  { key: '1h', label: 'Last 1h' },
  { key: '4h', label: 'Last 4h' },
  { key: '24h', label: 'Last 24h' },
  { key: 'today', label: 'Today' },
] as const;

/** The value sent when no window is selected - the controller's "no filter". */
export const DEFAULT_MONITORING_RANGE = '1h';

/** The polling intervals the refresh control offers, `0` being manual. */
export const MONITORING_REFRESH_OPTIONS = [
  { value: 0, label: 'Manual' },
  { value: 15000, label: '15s' },
  { value: 30000, label: '30s' },
  { value: 60000, label: '60s' },
] as const;

/** The interval the board starts on. */
export const DEFAULT_MONITORING_REFRESH_MS = 60000;
