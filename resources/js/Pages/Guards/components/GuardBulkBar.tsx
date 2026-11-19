import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';

interface GuardBulkBarProps {
  selectedCount: number;
  canCheckIn: boolean;
  canCheckOut: boolean;
  /** False when a site scan is required but no site is locked. */
  canAct: boolean;
  busy: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onClear: () => void;
}

/**
 * The sticky bar above the list while rows are selected.
 *
 * It stays put while the list scrolls, so the count and the two bulk actions
 * are always reachable - a bulk selection is meaningless if the actions that
 * use it scroll off screen.
 */
export default function GuardBulkBar({
  selectedCount,
  canCheckIn,
  canCheckOut,
  canAct,
  busy,
  onCheckIn,
  onCheckOut,
  onClear,
}: GuardBulkBarProps) {
  return (
    <div className="sticky top-0 z-10 rounded-xl bg-coin-700 p-4 text-white shadow-lg dark:bg-coin-800">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <IconMapper name="CheckSquare" size={22} />
          <span className="font-semibold">
            {selectedCount} {selectedCount === 1 ? 'guard' : 'guards'} selected
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCheckIn ? (
            <Button type="button" variant="secondary" disabled={!canAct || busy} onClick={onCheckIn}>
              <IconMapper name="LogIn" size={14} className="mr-1.5" />
              Check in
            </Button>
          ) : null}

          {canCheckOut ? (
            <Button type="button" variant="secondary" disabled={busy} onClick={onCheckOut}>
              <IconMapper name="LogOut" size={14} className="mr-1.5" />
              Check out
            </Button>
          ) : null}

          <Button type="button" variant="ghost" onClick={onClear} className="text-white hover:bg-white/20">
            Clear
          </Button>
        </div>
      </div>
    </div>
  );
}
