import { safeRoute } from '@/utils/route';

// ===================================================================
// Shift pattern route resolver (standing patterns, Control Room)
// ===================================================================
// Every route name the Patterns page calls, resolved once. The page, its form
// dialog and its materialise dialog each need one of these, and spelling the
// names out at each call site is how a rename reaches one file and misses the
// others. Routing every call through `safeRoute` means a missing route returns
// '#' instead of throwing and blanking the screen.
// ===================================================================

/** Every route the Patterns surface links to, fetches or posts to. */
export const patternRoutes = {
  /** The patterns page itself - the list and its filters. */
  index: (): string => safeRoute('control-room.roster.patterns.index'),
  /** Create a standing pattern. */
  store: (): string => safeRoute('control-room.roster.patterns.store'),
  /** Update one standing pattern. */
  update: (patternId: number): string => safeRoute('control-room.roster.patterns.update', patternId),
  /** Remove one standing pattern. */
  destroy: (patternId: number): string => safeRoute('control-room.roster.patterns.destroy', patternId),
  /** Why each guard is working or off across a window (JSON). */
  availability: (): string => safeRoute('control-room.roster.patterns.availability'),
  /** Build the roster for a horizon from the patterns (dry-run supported). */
  materialise: (): string => safeRoute('control-room.roster.patterns.materialise'),
} as const;

/** The id a per-pattern route falls back to when no pattern is selected. */
export const NO_PATTERN_ID = 0;
