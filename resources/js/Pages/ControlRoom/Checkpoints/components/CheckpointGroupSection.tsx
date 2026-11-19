import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import CheckpointCard from './CheckpointCard';
import type { CheckpointGroup } from '../checkpointDisplay';
import type { CheckpointGroupMode, CheckpointRow } from '../checkpointTypes';

export interface CheckpointGroupSectionProps {
  group: CheckpointGroup;
  /** How the list is grouped - decides the group's leading icon and the card's site line. */
  groupMode: CheckpointGroupMode;
  selectedIds: number[];
  onToggleSelect: (id: number) => void;
  onShowQr: (checkpoint: CheckpointRow) => void;
  onPrintQr: (checkpoint: CheckpointRow) => void;
  onEdit: (checkpoint: CheckpointRow) => void;
  onDelete: (checkpoint: CheckpointRow) => void;
  /** Bulk-print every QR checkpoint in this group. */
  onPrintGroup: (group: CheckpointGroup) => void;
}

/**
 * One labelled group of checkpoint tiles, with a "Print All" action for the QR
 * checkpoints it holds. The page composes one of these per group.
 */
export default function CheckpointGroupSection({
  group,
  groupMode,
  selectedIds,
  onToggleSelect,
  onShowQr,
  onPrintQr,
  onEdit,
  onDelete,
  onPrintGroup,
}: CheckpointGroupSectionProps) {
  const qrCount = group.checkpoints.filter((checkpoint) => checkpoint.type === 'qr').length;
  const countLabel = `${group.checkpoints.length} checkpoint${group.checkpoints.length === 1 ? '' : 's'}`;

  return (
    <Card className="p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 sm:text-lg">
          {groupMode === 'site' && <IconMapper name="MapPin" size={18} className="text-coin-600 dark:text-coin-400" />}
          {groupMode === 'type' && <IconMapper name="QrCode" size={18} className="text-coin-600 dark:text-coin-400" />}
          <span className="min-w-0 truncate">{group.label}</span>
          <span className="text-xs font-normal text-gray-500 dark:text-gray-400 sm:text-sm">({countLabel})</span>
        </h3>
        {qrCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => onPrintGroup(group)} className="gap-1">
            <IconMapper name="Printer" size={14} /> Print All
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {group.checkpoints.map((checkpoint) => (
          <CheckpointCard
            key={checkpoint.id}
            checkpoint={checkpoint}
            selected={selectedIds.includes(checkpoint.id)}
            onToggleSelect={onToggleSelect}
            onShowQr={onShowQr}
            onPrintQr={onPrintQr}
            onEdit={onEdit}
            onDelete={onDelete}
            showSite={groupMode !== 'site'}
          />
        ))}
      </div>
    </Card>
  );
}
