import React from 'react';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import DownCard from './DownCard';
import type { Down } from '../types';

/**
 * The active-downs list, as Control Room and Zone Commander render it: a
 * heading with the row count, then one card per down, or an empty state.
 */
export default function DownsCardList({
  downs,
  onEscalate,
  onResolve,
  onAbscond,
  onViewGuard,
  onDeployCover,
  showAbscond,
  showDeployCover,
}: {
  downs: Down[];
  onEscalate: (id: number) => void;
  onResolve: (id: number) => void;
  onAbscond: (id: number) => void;
  onViewGuard: (id: number) => void;
  onDeployCover: (down: Down) => void;
  showAbscond: boolean;
  showDeployCover: boolean;
}) {
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
        Active Downs
        <Badge variant="outline" className="text-gray-500 dark:text-gray-400">
          {downs.length}
        </Badge>
      </h2>

      {downs.length === 0 ? (
        <EmptyState title="No downs to display" description="All clear! New downs will appear here." size="sm" />
      ) : (
        <div className="space-y-3">
          {downs.map((down) => (
            <DownCard
              key={down.id}
              down={down}
              onEscalate={onEscalate}
              onResolve={onResolve}
              onAbscond={onAbscond}
              onViewGuard={onViewGuard}
              onDeployCover={onDeployCover}
              showAbscond={showAbscond}
              showDeployCover={showDeployCover}
            />
          ))}
        </div>
      )}
    </div>
  );
}
