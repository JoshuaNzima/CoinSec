import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { formatDateTime } from '@/lib/statusBadges';
import type { ActiveScanLock } from '@/types/supervisor';

interface ScanLockBannerProps {
  lock: ActiveScanLock;
}

/**
 * The active site-scan lock, as the scanner pipeline wrote it
 * (Supervisor Improvement Plan, Phase 5.1).
 *
 * Read-only on purpose: the lock is opened and cleared by the shared scanner
 * (`POST /scan/checkpoint` and the scanner's own Clear action), so this banner
 * only tells the supervisor which site is currently locked for them.
 */
export default function ScanLockBanner({ lock }: ScanLockBannerProps) {
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-900/40 dark:bg-green-950/30">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-600 text-white">
            <IconMapper name="Lock" size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold text-green-900 dark:text-green-100">
              {lock.site_name} is locked for you
            </p>
            <p className="text-xs text-green-800 dark:text-green-200">
              {lock.client_name}
              {lock.checkpoint_name ? ` - ${lock.checkpoint_name}` : ''}
            </p>
            <p className="mt-1 text-xs text-green-800 dark:text-green-200">
              Scanned {formatDateTime(lock.scanned_at)} - expires {formatDateTime(lock.expires_at)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
