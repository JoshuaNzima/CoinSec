import React from 'react';
import { EmptyState } from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import CheckpointGroupSection from './CheckpointGroupSection';
import type { CheckpointGroup } from '../checkpointDisplay';
import type { CheckpointGroupMode, CheckpointRow } from '../checkpointTypes';

export interface CheckpointListProps {
  groups: CheckpointGroup[];
  groupMode: CheckpointGroupMode;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onShowQr: (checkpoint: CheckpointRow) => void;
  onPrintQr: (checkpoint: CheckpointRow) => void;
  onEdit: (checkpoint: CheckpointRow) => void;
  onDelete: (checkpoint: CheckpointRow) => void;
  onPrintGroup: (group: CheckpointGroup) => void;
}

/**
 * The grouped checkpoint tiles, or the shared empty state when there are none.
 *
 * The page used to inline both branches - a hand-rolled empty `Card` and the
 * group loop - directly in its body. Splitting them here is what keeps the page
 * a shell, and routes the empty case through the shared `EmptyState` primitive
 * rather than a one-off card (design contract 8.4).
 */
export default function CheckpointList({
  groups,
  groupMode,
  selectedIds,
  onToggleSelect,
  onShowQr,
  onPrintQr,
  onEdit,
  onDelete,
  onPrintGroup,
}: CheckpointListProps) {
  const isEmpty = groups.every((group) => group.checkpoints.length === 0);

  if (isEmpty) {
    return (
      <EmptyState
        variant="card"
        icon={<IconMapper name="MapPin" size={48} />}
        title="No checkpoints found."
        description="Create checkpoints to generate QR codes for patrol scanning."
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {groups.map((group) => (
        <CheckpointGroupSection
          key={group.key}
          group={group}
          groupMode={groupMode}
          selectedIds={selectedIds}
          onToggleSelect={onToggleSelect}
          onShowQr={onShowQr}
          onPrintQr={onPrintQr}
          onEdit={onEdit}
          onDelete={onDelete}
          onPrintGroup={onPrintGroup}
        />
      ))}
    </div>
  );
}
