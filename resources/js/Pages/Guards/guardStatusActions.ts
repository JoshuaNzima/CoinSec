// ===================================================================
// Guard lifecycle actions (Guards plan Phase 1)
// ===================================================================
// Suspend, reinstate, dismiss, abscond, resign and retire are six menu items
// over four endpoints: `resign` carries the status change, so retiring is the
// same POST with `status: retired`. The label, the icon, the prompt and the
// body therefore live together here, and both the row menu and
// `guardManageActions` read this one table rather than each carrying half of
// it.
// ===================================================================

import type { GuardRow } from '@/types/guards';

/** Every lifecycle change the guards page can make. */
export type GuardStatusAction = 'suspend' | 'reinstate' | 'dismiss' | 'abscond' | 'resign' | 'retire';

/** One lifecycle change: how it reads, where it posts and what it sends. */
export interface GuardStatusActionSpec {
  key: GuardStatusAction;
  label: string;
  /** The `IconMapper` glyph. */
  icon: string;
  /** Tailwind classes for the menu item's label. */
  tone: string;
  /** The `GuardActionRoutes` entry every post for this action uses. */
  routeKey: 'suspend' | 'reinstate' | 'dismiss' | 'abscond' | 'resign';
  /** Fields sent alongside the reason. */
  extraBody: Record<string, string>;
  /**
   * The confirmation prompt, or `null` when the change is a plain restore that
   * needs no reason - reinstate is the only one.
   */
  prompt: string | null;
  /** Whether the action is offered for a guard in this status. */
  applies: (status: string) => boolean;
}

/** Status groups mirror `Guard::ACTIVE_STATUSES` and `Guard::INACTIVE_STATUSES`. */
const ACTIVE_STATUSES = ['active', 'on_leave', 'training'];
const INACTIVE_STATUSES = ['inactive', 'suspended', 'dismissed', 'absconded', 'resigned', 'retired'];

export function isGuardActive(status: string | null | undefined): boolean {
  return status !== undefined && status !== null && ACTIVE_STATUSES.includes(status);
}

/** Every lifecycle action, in the order the row menu lists them. */
export const GUARD_STATUS_ACTIONS: readonly GuardStatusActionSpec[] = [
  {
    key: 'suspend',
    label: 'Suspend',
    icon: 'Pause',
    tone: 'text-amber-600',
    routeKey: 'suspend',
    extraBody: {},
    prompt: 'Suspend this guard?',
    applies: (status) => isGuardActive(status),
  },
  {
    key: 'reinstate',
    label: 'Reinstate',
    icon: 'RotateCcw',
    tone: 'text-emerald-600',
    routeKey: 'reinstate',
    extraBody: {},
    prompt: null,
    applies: (status) => INACTIVE_STATUSES.includes(status) && status !== 'active',
  },
  {
    key: 'dismiss',
    label: 'Dismiss',
    icon: 'UserX',
    tone: 'text-red-600',
    routeKey: 'dismiss',
    extraBody: {},
    prompt: 'Dismiss this guard? This cannot be undone.',
    applies: (status) => isGuardActive(status),
  },
  {
    key: 'abscond',
    label: 'Absconded',
    icon: 'UserMinus',
    tone: 'text-rose-600',
    routeKey: 'abscond',
    extraBody: {},
    prompt: 'Mark this guard as absconded?',
    applies: (status) => isGuardActive(status),
  },
  {
    key: 'resign',
    label: 'Resigned',
    icon: 'LogOut',
    tone: 'text-orange-600',
    routeKey: 'resign',
    extraBody: {},
    prompt: 'Mark this guard as resigned?',
    applies: (status) => isGuardActive(status),
  },
  {
    key: 'retire',
    label: 'Retired',
    icon: 'Crown',
    tone: 'text-blue-600',
    routeKey: 'resign',
    extraBody: { status: 'retired' },
    prompt: 'Mark this guard as retired?',
    applies: (status) => isGuardActive(status),
  },
];

/** The spec for an action key. */
export function guardStatusAction(key: GuardStatusAction): GuardStatusActionSpec {
  const spec = GUARD_STATUS_ACTIONS.find((action) => action.key === key);
  if (!spec) {
    throw new Error(`Unknown guard status action: ${key}`);
  }
  return spec;
}

/** The actions offered for one guard, in menu order. */
export function guardStatusActionsFor(guard: GuardRow): GuardStatusActionSpec[] {
  const status = guard.status ?? '';
  return GUARD_STATUS_ACTIONS.filter((action) => action.applies(status));
}
