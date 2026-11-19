import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import GuardStatusMenu from '@/Pages/Guards/components/GuardStatusMenu';
import type { GuardModeFeatures } from '@/Pages/Guards/guardModes';
import type { GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type { GuardRow } from '@/types/guards';

/**
 * The per-row management actions: assign a site, read the full record, edit it,
 * hand it to a leader, or change its status.
 *
 * Which of the five exist is decided by the mode's feature flags alone - the
 * component never asks which surface it is on, so an operator with an
 * attendance-only mode sees only what those flags allow. The attendance
 * actions sit beside these in `GuardRowActions`; the two are separate because
 * one is about today's shift and the other about the guard's record.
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
}: {
  guard: GuardRow;
  features: GuardModeFeatures;
  busy: boolean;
  onAssignSite: (guard: GuardRow) => void;
  onView: (guard: GuardRow) => void;
  onEdit: (guard: GuardRow) => void;
  onAssignSupervisor: (guard: GuardRow) => void;
  onStatus: (guard: GuardRow, action: GuardStatusAction) => void;
}) {
  const hasAnything =
    features.assignSite || features.viewDetails || features.editGuard || features.assignSupervisor || features.suspendDismiss;

  if (!hasAnything) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {features.assignSite ? (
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

      {features.editGuard ? (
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

      {features.assignSupervisor ? (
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
