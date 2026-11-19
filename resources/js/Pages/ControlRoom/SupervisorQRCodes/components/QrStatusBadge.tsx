import React from 'react';
import { Badge } from '@/Components/ui/badge';

/**
 * The active/inactive pill for a site or a checkpoint.
 *
 * The old page rendered the same eleven-class conditional four times - once per
 * site row, once per site-needing-QR row, once per checkpoint row - each
 * spelling out its own `bg-green-100 text-green-800 dark:bg-green-900/30 ...`
 * string. They are one component on the shared `Badge` now, so the two lists
 * cannot drift apart (standard S2, contract 3.3.1).
 */

export interface QrStatusBadgeProps {
  /** The status a site carries, or a checkpoint's boolean folded to the same shape. */
  active: boolean;
  /** The word shown: sites read their own status, checkpoints read active/inactive. */
  label: string;
}

export default function QrStatusBadge({ active, label }: QrStatusBadgeProps) {
  return <Badge variant={active ? 'success' : 'default'}>{label}</Badge>;
}
