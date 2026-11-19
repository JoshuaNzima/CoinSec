import { Badge } from '@/Components/ui/badge';
import { CONTRACT_STATUS_LABELS, CONTRACT_STATUS_VARIANTS } from './contractStatus';

/**
 * The status pill shared by the dashboard ribbon and the contract list.
 *
 * The only export of this module, on purpose: `react-refresh/only-export-components`
 * refuses to treat a module as a refreshable boundary when it mixes a component
 * with plain values, so the status vocabulary lives in `contractStatus.ts` and
 * only the component lives here. (core-system plan 8.1)
 */
export function ContractStatusPill({ status, className = '' }: { status: string; className?: string }) {
  return (
    <Badge variant={CONTRACT_STATUS_VARIANTS[status] ?? 'default'} className={className}>
      {CONTRACT_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
