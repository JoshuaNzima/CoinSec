import React from 'react';
import { Link } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { checkpointRoutes } from '../../Checkpoints/checkpointRoutes';
import { checkpointLocationLabel, countLabel } from '../qrCodeDisplay';
import { startDownload } from '../qrCodeWindows';
import QrStatusBadge from './QrStatusBadge';
import type { QrCheckpoint } from '../qrCodeTypes';

// ===================================================================
// Checkpoint QR list (master Wave 3.1, Control Room cluster)
// ===================================================================
// The second tab. The old body rendered it from `checkpoints.filter(...)` on a
// prop the controller sends as a paginator, so this half of the page never
// rendered at all - the filter threw first. With the list read from
// `checkpoints.data`, the tab is what the copy promised: each QR checkpoint
// with its code, its site and client, a status badge, and the view/print pair.
// ===================================================================

export interface CheckpointQrListProps {
  checkpoints: QrCheckpoint[];
  onViewQr: (checkpoint: QrCheckpoint) => void;
  onPrint: (checkpoint: QrCheckpoint) => void;
}

export default function CheckpointQrList({ checkpoints, onViewQr, onPrint }: CheckpointQrListProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Checkpoint QR Codes</h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              {countLabel(checkpoints.length, 'checkpoint')} with QR codes for patrol scanning. Each
              checkpoint's unique code is embedded in its QR.
            </p>
          </div>
          {checkpoints.length > 0 && (
            <Button
              variant="outline"
              onClick={() => startDownload(checkpointRoutes.downloadBulk())}
              className="shrink-0"
            >
              <IconMapper name="Download" size={16} className="mr-1" />
              Download all
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {checkpoints.length === 0 ? (
          <EmptyState
            title="No QR checkpoints yet"
            description="Add a checkpoint with the QR technology and its code will be printable from here."
            size="sm"
            action={
              <Button asChild>
                <Link href={checkpointRoutes.index()}>
                  <IconMapper name="Plus" size={14} className="mr-1" />
                  Add checkpoints
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="max-h-[600px] space-y-3 overflow-y-auto">
            {checkpoints.map((checkpoint) => (
              <div
                key={checkpoint.id}
                className="rounded-lg border border-gray-200 bg-white/60 p-3 dark:border-gray-800 dark:bg-gray-950/20"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium text-gray-900 dark:text-gray-100">
                        {checkpoint.name}
                      </span>
                      <QrStatusBadge
                        active={checkpoint.is_active}
                        label={checkpoint.is_active ? 'active' : 'inactive'}
                      />
                    </div>
                    <div className="mt-1 font-mono text-xs text-coin-600 dark:text-coin-400">
                      {checkpoint.code}
                    </div>
                    <div className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">
                      {checkpointLocationLabel(checkpoint)}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => onViewQr(checkpoint)}>
                      View QR
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => onPrint(checkpoint)}>
                      <IconMapper name="Printer" size={14} className="mr-1" />
                      Print
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
