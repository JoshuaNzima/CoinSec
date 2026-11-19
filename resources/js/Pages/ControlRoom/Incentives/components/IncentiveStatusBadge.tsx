import { Badge } from '@/Components/ui/badge';
import { incentiveStatusMeta } from '../incentiveDisplay';

// ===================================================================
// Incentive status badge (master Wave 3.1, Control Room)
// ===================================================================
// Replaces the same six-branch `getStatusColor` switch that Index, Entries and
// Supervisor each declared for themselves. All three returned a `text-*-600`
// leg with no `dark:` counterpart, so on the dark surface the label was
// amber-on-amber. The classes now come from one map that carries both themes.
// ===================================================================

interface Props {
  /** The raw status the API sent. Unknown values render as-is. */
  status: string;
  className?: string;
}

/** A badge for an incentive entry's or supervisor record's status. */
export default function IncentiveStatusBadge({ status, className = '' }: Props) {
  const meta = incentiveStatusMeta(status);
  return (
    <Badge variant="outline" className={`${meta.className} ${className}`}>
      {meta.label}
    </Badge>
  );
}
