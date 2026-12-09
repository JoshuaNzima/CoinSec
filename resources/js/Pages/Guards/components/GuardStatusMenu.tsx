import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/Components/ui/dropdown-menu';
import { guardStatusActionsFor, type GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type { GuardRow } from '@/types/guards';

/**
 * The row's lifecycle menu.
 *
 * Active guards can move into an inactive status; inactive guards are offered
 * only Reinstate. The menu reports the choice while the page owns confirmation
 * and submission.
 */
export default function GuardStatusMenu({
  guard,
  busy,
  onSelect,
}: {
  guard: GuardRow;
  busy: boolean;
  onSelect: (action: GuardStatusAction) => void;
}) {
  const actions = guardStatusActionsFor(guard);

  if (actions.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          title="More actions"
          aria-label={`More actions for ${guard.name}`}
        >
          <IconMapper name="MoreVertical" size={16} />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        {actions.map((action) => (
          <DropdownMenuItem key={action.key} onSelect={() => onSelect(action.key)} className="cursor-pointer gap-2">
            <IconMapper name={action.icon} size={14} className={action.tone} />
            <span className={action.tone}>{action.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
