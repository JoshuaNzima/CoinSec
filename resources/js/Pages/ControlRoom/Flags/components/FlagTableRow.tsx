import React from 'react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { TableCell, TableRow } from '@/Components/ui/table';
import IconMapper from '@/Components/IconMapper';
import { flagStatusClasses, flagStatusLabel, flagTargetName, flagTypeLabel, formatFlagDate } from '../flagDisplay';
import type { FlagRow } from '../flagTypes';

// ===================================================================
// One flag, as a table row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The desktop half of the list. Lifted out of the page body's nested map so the
// row's cells are a component with a name, and so the mobile card and the
// desktop row read the same five presentation helpers rather than each
// spelling the derivations out.
// ===================================================================

export interface FlagTableRowProps {
  flag: FlagRow;
  onView: (flag: FlagRow) => void;
}

export default function FlagTableRow({ flag, onView }: FlagTableRowProps) {
  return (
    <TableRow className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
      <TableCell className="font-medium">#{flag.id}</TableCell>
      <TableCell>{flagTargetName(flag)}</TableCell>
      <TableCell>{flagTypeLabel(flag.flaggable_type)}</TableCell>
      <TableCell className="min-w-48">{flag.reason || '—'}</TableCell>
      <TableCell>
        <Badge className={flagStatusClasses(flag.status)}>{flagStatusLabel(flag.status)}</Badge>
      </TableCell>
      <TableCell>{flag.reporter?.name || '—'}</TableCell>
      <TableCell>{formatFlagDate(flag.created_at)}</TableCell>
      <TableCell className="text-right">
        <Button variant="ghost" size="sm" className="gap-1" onClick={() => onView(flag)}>
          <IconMapper name="Eye" size={16} />
          View
        </Button>
      </TableCell>
    </TableRow>
  );
}
