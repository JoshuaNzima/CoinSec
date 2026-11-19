import { safeRoute } from '@/utils/route';

// ===================================================================
// Incentives route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// The five routes this surface owns, all under the
// `control-room.incentives.` name prefix in `routes/modules/control-room.php`.
// The five pages spelled eleven named-route calls out inline across four
// files, so a renamed route threw inside render and blanked the page instead
// of leaving a dead link (core 5.1, design contract 8.11).
// ===================================================================

/** Every route the incentives surface owns. */
export const incentiveRoutes = {
  /** The read-only incentives dashboard. */
  index: (): string => safeRoute('control-room.incentives.index'),

  /** All incentive entries, filtered by status, type and period. */
  entries: (): string => safeRoute('control-room.incentives.entries'),

  /** Supervisor incentive records for one month. */
  supervisor: (): string => safeRoute('control-room.incentives.supervisor'),

  /** The signed-in supervisor's own balance for one month. */
  myBalance: (): string => safeRoute('control-room.incentives.my-balance'),

  /** Every supervisor's balance for one month. */
  supervisorBalances: (): string => safeRoute('control-room.incentives.supervisor-balances.index'),
} as const;
