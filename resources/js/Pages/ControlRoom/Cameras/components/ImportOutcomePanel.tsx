import React from 'react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';

/**
 * What the import dialog shows once the request came back with cameras in it.
 *
 * The controller's message is the source of truth for the count - the quick
 * path reports how many were created and how many channels were skipped, and
 * the selected path answers from a flash message - so this panel only lays it
 * out and offers the two next steps.
 */
interface ImportOutcomePanelProps {
  message: string;
  onViewCameras: () => void;
  onClose: () => void;
}

export function ImportOutcomePanel({ message, onViewCameras, onClose }: ImportOutcomePanelProps) {
  return (
    <div className="rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4">
      <div className="flex items-start gap-3">
        <IconMapper name="CheckCircle" size={20} className="mt-0.5 text-green-600 dark:text-green-400" />
        <div>
          <div className="text-sm font-semibold text-green-900 dark:text-green-200">Import Successful</div>
          <p className="text-sm text-green-700 dark:text-green-300 mt-1">{message}</p>
          <div className="mt-3 flex gap-2">
            <Button onClick={onViewCameras}>View Cameras</Button>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImportOutcomePanel;
