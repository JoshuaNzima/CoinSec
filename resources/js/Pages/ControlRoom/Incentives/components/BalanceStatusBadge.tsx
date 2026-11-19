import { Badge } from '@/Components/ui/badge';
import { balanceStatusMeta } from '../incentiveDisplay';

// ===================================================================
// Balance status badge (master Wave 3.1, Control Room)
// ===================================================================
// `SupervisorBalance.tsx` and `SupervisorBalancesIndex.tsx` each declared their
// own `getStatusBadge` for the same three states (`active`, `disbursed`,
// `processing`) and returned different colours for them - green/blue/yellow on
// one page, `bg-green-600`/`bg-blue-600`/`bg-yellow-600` on the other. One map
// now, in `incentiveDisplay.ts`.
// ===================================================================

interface Props {
  /** The raw balance status the API sent. Unknown values render as-is. */
  status: string;
  className?: string;
}

/** A badge for a supervisor balance's status. */
export default function BalanceStatusBadge({ status, className = '' }: Props) {
  const meta = balanceStatusMeta(status);
  return (
    <Badge variant="outline" className={`${meta.className} ${className}`}>
      {meta.label}
    </Badge>
  );
}
