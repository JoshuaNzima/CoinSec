import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatDateTime } from '@/lib/statusBadges';
import type { ScanRow } from '@/types/supervisor';

interface ScanTableProps {
  scans: ScanRow[];
  /** Hide the site column when the page is already scoped to one site. */
  showSite?: boolean;
  emptyDescription?: string;
}

/**
 * The checkpoint scan table shared by the patrol dashboard, the site view and
 * the scan history (Supervisor Improvement Plan, Phase 5.1).
 *
 * It is read-only by design: scanning is a platform capability and this surface
 * never records one (Phase 4.1). Rows come from the controller already shaped,
 * so the table never reaches for a relation.
 */
export default function ScanTable({
  scans,
  showSite = true,
  emptyDescription = 'No checkpoint scans recorded yet.',
}: ScanTableProps) {
  if (scans.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
        <IconMapper name="QrCode" size={24} className="mx-auto text-gray-400 dark:text-gray-500" />
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Checkpoint</TableHead>
          {showSite ? <TableHead>Site</TableHead> : null}
          <TableHead>Scanned by</TableHead>
          <TableHead>When</TableHead>
          <TableHead>Location</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {scans.map((scan) => (
          <TableRow key={scan.id}>
            <TableCell>
              <div className="font-medium text-gray-900 dark:text-gray-100">
                {scan.checkpoint?.name ?? 'Checkpoint removed'}
              </div>
              {scan.checkpoint?.code ? (
                <div className="font-mono text-xs text-gray-500 dark:text-gray-400">{scan.checkpoint.code}</div>
              ) : null}
            </TableCell>
            {showSite ? (
              <TableCell>
                <div className="text-gray-900 dark:text-gray-100">{scan.site?.name ?? '-'}</div>
                {scan.site?.client ? (
                  <div className="text-xs text-gray-500 dark:text-gray-400">{scan.site.client}</div>
                ) : null}
              </TableCell>
            ) : null}
            <TableCell className="text-gray-700 dark:text-gray-300">{scan.scanned_by ?? '-'}</TableCell>
            <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-300">
              {formatDateTime(scan.scanned_at)}
            </TableCell>
            <TableCell>
              <Badge variant={scan.location_verified ? 'success' : 'warning'}>
                <IconMapper
                  name={scan.location_verified ? 'CheckCircle2' : 'AlertTriangle'}
                  size={12}
                  className="mr-1"
                />
                {scan.location_verified ? 'Verified' : 'Unverified'}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
