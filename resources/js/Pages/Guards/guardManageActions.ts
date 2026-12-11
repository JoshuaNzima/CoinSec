// ===================================================================
// Guard record writes, bound to a mode (Guards plan Phase 1)
// ===================================================================
// Lifecycle changes and supervisor assignment are the same buttons on both
// management surfaces, but they do not post the same thing. Admin assigns a
// supervisor by user id; Control Room assigns a guard leader by guard id,
// because a Control Room leads guards with guards. `guardActionRoutes` already
// knows the names and `guardStatusActions` knows what each lifecycle change
// sends; this module is the join.
// ===================================================================

import { router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import { guardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import { guardStatusAction, type GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type { GuardRow, GuardsMode } from '@/types/guards';
import { showAlert, showConfirm } from '@/Components/ui/dialog-service';


export type { GuardStatusAction };

/** Every guard-record write a management surface makes, for one mode. */
export interface GuardManageActions {
  setStatus(guard: GuardRow, action: GuardStatusAction, reason: string, onDone?: () => void): void;
  assignSupervisor(guardIds: number[], assigneeId: number, onDone?: () => void): void;
  unassignSupervisor(guardIds: number[], onDone?: () => void): void;
  deleteGuard(guard: GuardRow, onDone?: () => void): void;
}

/** Build the record actions for a mode. */
export function guardManageActions(mode: GuardsMode): GuardManageActions {
  const routes = guardActionRoutes(mode);
  const isControlRoom = mode === 'control-room';

  return {
    setStatus: (guard, action, reason, onDone) => {
      const spec = guardStatusAction(action);
      const name = routes[spec.routeKey];
      if (name === null) return;

      // Reinstate is the only change with no reason column; the rest append the
      // operator's reason to the guard's notes, and `retire` rides `resign`
      // with its own status value.
      const body = spec.prompt === null ? { ...spec.extraBody } : { reason, ...spec.extraBody };

      router.post(safeRoute(name, guard.id), body, {
        preserveScroll: true,
        onSuccess: () => onDone?.(),
      });
    },

    assignSupervisor: (guardIds, assigneeId, onDone) => {
      if (routes.assignSupervisor === null) return;

      const body = isControlRoom
        ? { guard_ids: guardIds, leader_id: assigneeId }
        : { guard_ids: guardIds, supervisor_id: assigneeId };

      router.post(safeRoute(routes.assignSupervisor), body, {
        preserveScroll: true,
        onSuccess: () => onDone?.(),
      });
    },

    unassignSupervisor: async (guardIds, onDone) => {
      if (routes.unassignSupervisor === null) return;
      if (!await showConfirm('Unassign the supervisor from the selected guard(s)?')) return;

      router.post(safeRoute(routes.unassignSupervisor), { guard_ids: guardIds }, {
        preserveScroll: true,
        onSuccess: () => onDone?.(),
        onError: (errors) => {
          const message = Object.values(errors).find((error) => typeof error === 'string');
          void showAlert(typeof message === 'string' ? message : 'Could not unassign the supervisor.');
        },
      });
    },

    deleteGuard: async (guard, onDone) => {
      if (routes.guardDestroy === null) return;
      if (!await showConfirm(`Delete ${guard.name}? This cannot be undone.`)) return;

      router.delete(safeRoute(routes.guardDestroy, guard.id), {
        preserveScroll: true,
        onSuccess: () => onDone?.(),
      });
    },
  };
}
