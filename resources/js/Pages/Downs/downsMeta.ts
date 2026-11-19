// ===================================================================
// Downs page mode matrix and routes (master Wave 2.5)
// ===================================================================
// `Pages/Downs/Index.tsx` is one page rendered by four controllers, each in a
// different `mode`. This module is the single place that decides what a mode
// shows and which routes it calls: the page never writes `if (mode === ...)`
// itself, on the same three-helper pattern `Pages/Reports/reportsMeta.ts`
// established.
//
//   downsModeFeatures(mode)  which surfaces and tiles the mode renders
//   downsModeCopy(mode)      the page title, description and shell title
//   downsRoutes(mode)        every route name the mode calls, resolved once
// ===================================================================

import type { DownsMode } from './types';

/** The mode a page with no `mode` prop falls back to - the widest surface. */
export const DEFAULT_DOWNS_MODE = 'admin' as const;

/** Every `DownsMode`, in the order the page's own resolution understands them. */
export const DOWNS_MODES: readonly DownsMode[] = ['admin', 'control-room', 'zone-commander', 'hr'];

/** The top-level surfaces a mode may switch on. */
export interface DownsModeFeatures {
  /** Admin: action tiles, the embedded report form and the plain list. */
  admin: boolean;
  /** Control Room: page-level report button, down cards and a paginator. */
  controlRoom: boolean;
  /** Zone Commander: page-level report button and down cards, no paginator. */
  zoneCommander: boolean;
  /** HR: list surface with HR-scoped lifecycle actions. */
  hr: boolean;
  /**
   * Whether the KPI row carries the Absconding tile.
   *
   * Zone Commander does not manage absconding, so its controller neither
   * sends the counter nor offers the action.
   */
  abscondingStat: boolean;
}

/** The feature matrix, one row per mode. */
export const DOWNS_MODE_FEATURES: Record<DownsMode, DownsModeFeatures> = {
  admin: { admin: true, controlRoom: false, zoneCommander: false, hr: false, abscondingStat: true },
  'control-room': { admin: false, controlRoom: true, zoneCommander: false, hr: false, abscondingStat: true },
  'zone-commander': { admin: false, controlRoom: false, zoneCommander: true, hr: false, abscondingStat: false },
  hr: { admin: false, controlRoom: false, zoneCommander: false, hr: true, abscondingStat: true },
};

/** The mode's feature flags, for a `mode` that may have arrived undefined. */
export function downsModeFeatures(mode: DownsMode = DEFAULT_DOWNS_MODE): DownsModeFeatures {
  return DOWNS_MODE_FEATURES[mode] ?? DOWNS_MODE_FEATURES[DEFAULT_DOWNS_MODE];
}

/**
 * Coerce whatever arrived on the `mode` prop into a `DownsMode`.
 *
 * A controller always sends one of `DOWNS_MODES`, but a stale cache or a
 * hand-typed URL can hand the page anything. An unrecognised value falls
 * through to `DEFAULT_DOWNS_MODE` rather than indexing the matrix to
 * `undefined` - a wrong surface beats a blank page.
 */
export function resolveDownsMode(mode: unknown): DownsMode {
  return typeof mode === 'string' && (DOWNS_MODES as readonly string[]).includes(mode)
    ? (mode as DownsMode)
    : DEFAULT_DOWNS_MODE;
}

/** Every route name a report-capable mode calls. Resolved once, so a name cannot drift. */
export interface DownsRoutes {
  /** The `zone` / `control-room` / `admin` prefix the mode's names carry. */
  prefix: string;
  /** The guard-details JSON endpoint, for the guard dialog. */
  guardJson: string;
  /** The site-search endpoint, for the report and cover forms. */
  sitesJson: string;
  /** The guard-search endpoint, for the report forms. */
  guardsSearch: string;
  /** Assign a guard to a site - the deploy-cover action. */
  assignSite: string;
  /** Create a down. */
  store: string;
  escalate: string;
  resolve: string;
  abscond: string;
}

/**
 * Resolve route names for the report-capable modes. HR only needs its
 * lifecycle actions, which `downActions` binds directly to HR routes.
 *
 * The three prefixes are not interchangeable: Zone Commander's site search is
 * `zone.sites.json` while the other two use `clients.sites.json`, and its guard
 * details endpoint is the bare `guards.json`. Both exceptions are handled here
 * rather than at the call site, which is how the original page kept them apart.
 */
export function downsRoutes(mode: Exclude<DownsMode, 'hr'> = DEFAULT_DOWNS_MODE): DownsRoutes {
  const prefix = mode === 'zone-commander' ? 'zone' : mode === 'control-room' ? 'control-room' : 'admin';

  return {
    prefix,
    guardJson: mode === 'zone-commander' ? 'guards.json' : `${prefix}.guards.json`,
    sitesJson: mode === 'zone-commander' ? 'zone.sites.json' : `${prefix}.clients.sites.json`,
    guardsSearch: `${prefix}.guards.search`,
    assignSite: `${prefix}.guards.assign-site`,
    store: `${prefix}.downs.store`,
    escalate: `${prefix}.downs.escalate`,
    // Control Room resolves through its own action; the other two use the
    // generic one. The two differ in the payload, not just the name.
    resolve: mode === 'control-room' ? 'control-room.downs.resolve' : `${prefix}.downs.resolve`,
    abscond: `${prefix}.downs.abscond`,
  };
}

/** The page's title block and the app shell's top-bar title. */
export interface DownsModeCopy {
  /** The `h1` on the page. */
  title: string;
  /** One line under the title. */
  description: string;
  /** The title the app shell renders in its top bar. */
  shellTitle: string;
}

/** The title, description and shell title for a mode. */
export function downsModeCopy(mode: DownsMode = DEFAULT_DOWNS_MODE): DownsModeCopy {
  switch (mode) {
    case 'zone-commander':
      return {
        title: 'Zone Downs',
        description: 'Report and track coverage downs in your zone.',
        shellTitle: 'Zone Downs',
      };
    case 'control-room':
      return {
        title: 'Downs Management',
        description: 'Report, track, and resolve coverage downs across client sites.',
        shellTitle: 'Downs Management',
      };
    case 'hr':
      return {
        title: 'HR Downs',
        description: 'View and manage operational coverage downs.',
        shellTitle: 'HR Downs',
      };
    default:
      return {
        title: 'Downs Management',
        description: 'Report, track, and resolve coverage downs.',
        shellTitle: 'Downs Management',
      };
  }
}
