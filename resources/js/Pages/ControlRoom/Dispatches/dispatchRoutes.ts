import { safeRoute } from '@/utils/route';

// ===================================================================
// Dispatches route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the dispatch surface posts to, resolved once. The page used to
// spell two raw `route` calls out inline, which is how a renamed route became a
// runtime 500 rather than a dead button. Routing them through `safeRoute` means
// a missing route returns '#' instead of throwing and blanking the board
// (core 5.1, design contract 8.11).
// ===================================================================

export const dispatchRoutes = {
  /** The list itself, and the redirect target after a create. */
  index: (): string => safeRoute('control-room.dispatches.index'),

  /** Create a dispatch. */
  store: (): string => safeRoute('control-room.dispatches.store'),

  /** Close a dispatch out with its return readings. */
  returnVehicle: (dispatchId: number): string => safeRoute('control-room.dispatches.return', dispatchId),
} as const;
