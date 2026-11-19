import { router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import { downsRoutes } from './downsMeta';
import type { DownsMode } from './types';

// ===================================================================
// A down's lifecycle actions, resolved for a mode (master Wave 2.5).
// ===================================================================
// Escalate, resolve and abscond are the same three buttons on every surface,
// but the route a mode posts to differs: Control Room resolves through
// `resolveWithIncentive`, which validates a `resolution_type`, while HR,
// Admin, and Zone Commander use their plain resolve actions. Resolving the
// names once here stops the copies from drifting apart.
// ===================================================================

/** The `resolution_type` the Control Room's resolve action validates on. */
const CONTROL_ROOM_RESOLUTION_TYPE = 'control_room_resolved';

/** What a down's lifecycle buttons do, bound to a mode's route set. */
export interface DownActions {
  escalate: (downId: number) => void;
  resolve: (downId: number) => void;
  abscond: (downId: number) => void;
}

/** Build the three lifecycle actions for a mode. */
export function downActions(mode: DownsMode): DownActions {
  const routes =
    mode === 'hr'
      ? {
          escalate: 'hr.downs.escalate',
          resolve: 'hr.downs.resolve',
          abscond: 'hr.downs.abscond',
        }
      : downsRoutes(mode);

  return {
    escalate: (downId) => {
      router.post(safeRoute(routes.escalate, downId));
    },
    resolve: (downId) => {
      if (mode === 'control-room') {
        router.post(safeRoute(routes.resolve, downId), { resolution_type: CONTROL_ROOM_RESOLUTION_TYPE });
      } else {
        router.post(safeRoute(routes.resolve, downId));
      }
    },
    abscond: (downId) => {
      router.post(safeRoute(routes.abscond, downId));
    },
  };
}
