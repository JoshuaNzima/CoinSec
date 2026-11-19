import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { formatDistanceToNow } from '@/Components/format';
import { downStatusTone, downTypeTone } from './downStatusTone';
import type { Down } from '../types';

/**
 * One down, as the Control Room and Zone Commander lists render it.
 *
 * Abscond is Zone Commander's to omit (`showAbscond`) and Coverage is Control
 * Room's, so both are flags rather than a second card component - the two
 * modes would otherwise drift on everything else.
 */
export default function DownCard({
  down,
  onEscalate,
  onResolve,
  onAbscond,
  onViewGuard,
  onDeployCover,
  showAbscond,
  showDeployCover,
}: {
  down: Down;
  onEscalate: (id: number) => void;
  onResolve: (id: number) => void;
  onAbscond?: (id: number) => void;
  onViewGuard: (id: number) => void;
  onDeployCover?: (down: Down) => void;
  showAbscond: boolean;
  showDeployCover: boolean;
}) {
  const status = downStatusTone(down.status);
  const type = downTypeTone(down.type);
  const isResolved = down.status === 'resolved';
  const guardId = down.guard_relation?.id ?? down.guard?.id ?? null;
  const guardName = down.guard_relation?.name ?? down.guard?.name ?? '';

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={`border ${status.badgeClass}`}>
            {status.label}
            {down.escalation_level > 0 && ` - L${down.escalation_level}`}
          </Badge>
          <span className={`text-xs font-medium ${type.colour}`}>{type.label}</span>
        </div>
        <span className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
          {down.created_at ? formatDistanceToNow(down.created_at) : ''}
        </span>
      </div>

      <h3 className="mt-3 line-clamp-2 text-base font-semibold text-gray-900 dark:text-gray-100">{down.title}</h3>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
        {down.client && (
          <span className="flex items-center gap-1">
            <IconMapper name="Building" size={12} />
            {down.client.name}
          </span>
        )}
        {down.client_site && (
          <span className="flex items-center gap-1">
            <IconMapper name="MapPin" size={12} />
            {down.client_site.name}
          </span>
        )}
        {down.reporter && (
          <span className="flex items-center gap-1">
            <IconMapper name="User" size={12} />
            {down.reporter.name}
          </span>
        )}
      </div>

      {down.description && (
        <p className="mt-2 line-clamp-2 text-sm text-gray-500 dark:text-gray-400">{down.description}</p>
      )}

      {guardId && guardName && (
        <button
          type="button"
          onClick={() => onViewGuard(guardId)}
          className="mt-3 flex items-center gap-1 text-xs text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
        >
          <IconMapper name="Shield" size={12} />
          {guardName}
          {down.guard_relation?.employee_id ? ` (${down.guard_relation.employee_id})` : ''}
        </button>
      )}

      {!isResolved && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
          {showDeployCover && onDeployCover && (
            <Button variant="outline" size="sm" onClick={() => onDeployCover(down)}>
              <IconMapper name="Users" size={14} className="mr-1" />
              Cover
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onEscalate(down.id)}>
            <IconMapper name="TrendingUp" size={14} className="mr-1" />
            Escalate
          </Button>
          <Button variant="outline" size="sm" onClick={() => onResolve(down.id)}>
            <IconMapper name="CheckCircle" size={14} className="mr-1" />
            Resolve
          </Button>
          {showAbscond && onAbscond && down.status !== 'absconding' && (
            <Button variant="outline" size="sm" onClick={() => onAbscond(down.id)}>
              <IconMapper name="ShieldAlert" size={14} className="mr-1" />
              Abscond
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
