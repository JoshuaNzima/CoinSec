import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import type { ActiveScanLock } from '@/types/supervisor';

interface GuardScanStatusProps {
  activeScan: ActiveScanLock | null;
  /** When false, no scan is required and the control stays hidden. */
  requireSiteScan: boolean;
  onOpenScanner: () => void;
}

/**
 * The site-lock indicator for the page header.
 *
 * While a scan is locked the locked site is shown, because every check-in
 * writes to it; without one, and only when the platform requires a scan, the
 * operator is offered the scanner.
 */
export default function GuardScanStatus({ activeScan, requireSiteScan, onOpenScanner }: GuardScanStatusProps) {
  if (activeScan) {
    return (
      <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 sm:w-auto dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200">
        <span className="inline-flex min-w-0 items-center gap-2">
          <IconMapper name="MapPin" size={14} />
          <span className="truncate font-medium">{activeScan.site_name}</span>
        </span>
        <Button size="sm" variant="ghost" onClick={onOpenScanner} className="shrink-0">
          Change
        </Button>
      </div>
    );
  }

  if (!requireSiteScan) return null;

  return (
    <Button type="button" variant="outline" onClick={onOpenScanner} className="w-full sm:w-auto">
      <IconMapper name="ScanLine" size={16} className="mr-2" />
      Scan site
    </Button>
  );
}
