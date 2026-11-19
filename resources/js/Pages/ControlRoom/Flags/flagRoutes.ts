import { safeRoute } from '@/utils/route';

// ===================================================================
// Flags route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the flags surface posts to or links to, resolved once. The three
// pages used to spell thirteen raw `route` calls out inline between them, which
// is how a renamed route became a runtime 500 rather than a dead link. Routing
// them through `safeRoute` means a missing route returns '#' instead of throwing
// and blanking the board (core 5.1, design contract 8.11).
// ===================================================================

/** Every route the flags surface reads, posts to or opens. */
export const flagRoutes = {
  /** The list itself. Query values are appended by the caller's `router.get`. */
  index: (): string => safeRoute('control-room.flags.index'),

  /** One flag's detail page. */
  show: (flagId: number): string => safeRoute('control-room.flags.show', flagId),

  /** Create a flag. */
  store: (): string => safeRoute('control-room.flags.store'),

  /** Save a review decision plus notes. */
  update: (flagId: number): string => safeRoute('control-room.flags.update', flagId),

  /** Move a flag to `under_review`. */
  acknowledge: (flagId: number): string => safeRoute('control-room.flags.acknowledge', flagId),

  /** Move a flag to `resolved`. */
  resolve: (flagId: number): string => safeRoute('control-room.flags.resolve', flagId),

  /** Raise a flag's escalation level. */
  escalate: (flagId: number): string => safeRoute('control-room.flags.escalate', flagId),
} as const;
