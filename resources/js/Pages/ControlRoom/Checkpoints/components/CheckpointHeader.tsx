import React from 'react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { checkpointRoutes } from '../checkpointRoutes';

export interface CheckpointHeaderProps {
  /** How many QR checkpoints are ticked for bulk print; hides the button at zero. */
  selectedCount: number;
  onPrintSelected: () => void;
  onAdd: () => void;
}

/**
 * The checkpoint list's page header.
 *
 * The title block, the conditional bulk-print button, the "Download All QR"
 * link and the "Add Checkpoint" button - lifted out of the page body so the
 * page reads as a list of sections rather than a wall of markup.
 */
export default function CheckpointHeader({ selectedCount, onPrintSelected, onAdd }: CheckpointHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100 sm:text-2xl">Checkpoint Management</h1>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Create and manage checkpoints with QR codes for patrol scanning.
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        {selectedCount > 0 && (
          <Button onClick={onPrintSelected} variant="secondary" className="w-full gap-2 sm:w-auto">
            <IconMapper name="Printer" size={16} /> Print Selected ({selectedCount})
          </Button>
        )}
        <Button asChild variant="outline" className="w-full gap-2 sm:w-auto">
          <a href={checkpointRoutes.downloadBulk()}>
            <IconMapper name="Download" size={16} /> Download All QR
          </a>
        </Button>
        <Button onClick={onAdd} className="w-full gap-2 sm:w-auto">
          <IconMapper name="Plus" size={16} /> Add Checkpoint
        </Button>
      </div>
    </div>
  );
}
