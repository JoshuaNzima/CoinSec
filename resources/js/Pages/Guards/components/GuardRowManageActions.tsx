import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import GuardStatusMenu from '@/Pages/Guards/components/GuardStatusMenu';
import { isGuardActive } from '@/Pages/Guards/guardStatusActions';
import type { GuardModeFeatures } from '@/Pages/Guards/guardModes';
import type { GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type { GuardRow } from '@/types/guards';

/**
 * The per-row management actions: assign a site, read the full record, edit it,
 * hand it to a leader, or change its status.
 *
 * The mode's feature flags decide which actions exist, while inactive guards
 * retain only details and reinstatement. Attendance actions sit beside these
 * in `GuardRowActions`.
 */
export default function GuardRowManageActions({
  guard,
  features,
  busy,
  onAssignSite,
  onView,
  onEdit,
  onAssignSupervisor,
  onStatus,
  canPromote = false,
  onPromote,
}: {
  guard: GuardRow;
  features: GuardModeFeatures;
  busy: boolean;
  onAssignSite: (guard: GuardRow) => void;
  onView: (guard: GuardRow) => void;
  onEdit: (guard: GuardRow) => void;
  onAssignSupervisor: (guard: GuardRow) => void;
  onStatus: (guard: GuardRow, action: GuardStatusAction) => void;
  canPromote?: boolean;
  onPromote?: (guard: GuardRow) => void;
}) {
  const isActive = isGuardActive(guard.status);
  const hasAnything =
    features.viewDetails ||
    (isActive && (features.assignSite || features.editGuard || features.assignSupervisor || canPromote)) ||
    features.suspendDismiss;

  if (!hasAnything) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {isActive && features.assignSite ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onAssignSite(guard)}
          title="Assign site"
          aria-label={`Assign ${guard.name} to a site`}
        >
          <IconMapper name="MapPin" size={16} />
        </Button>
      ) : null}

      {features.viewDetails ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onView(guard)}
          title="View details"
          aria-label={`View ${guard.name}`}
        >
          <IconMapper name="Eye" size={16} />
        </Button>
      ) : null}

      {isActive && features.editGuard ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onEdit(guard)}
          title="Edit guard"
          aria-label={`Edit ${guard.name}`}
        >
          <IconMapper name="Pencil" size={16} />
        </Button>
      ) : null}

      {isActive && canPromote && onPromote ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onPromote(guard)}
          title="Promote guard"
          aria-label={`Promote ${guard.name}`}
        >
          <IconMapper name="ArrowUpCircle" size={16} />
        </Button>
      ) : null}

      {isActive && features.assignSupervisor ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={() => onAssignSupervisor(guard)}
          title="Assign leader"
          aria-label={`Assign a leader to ${guard.name}`}
        >
          <IconMapper name="UserPlus" size={16} />
        </Button>
      ) : null}

      {features.suspendDismiss ? (
        <GuardStatusMenu guard={guard} busy={busy} onSelect={(action) => onStatus(guard, action)} />
      ) : null}
    </div>
  );
}
