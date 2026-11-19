import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { formatCurrencyMWK } from '@/Components/format';
import { formatDate } from '../incentiveDisplay';
import IncentiveStatusBadge from './IncentiveStatusBadge';
import type { IncentiveEntryRow } from '../incentiveTypes';

// ===================================================================
// Recent entries card (master Wave 3.1, Control Room)
// ===================================================================
// The dashboard's last ten pending/approved entries. The old page only rendered
// this card when the list was non-empty, so an operator who had cleared the
// queue saw the section vanish with no explanation. It now always renders and
// says so when empty.
// ===================================================================

interface Props {
  entries: IncentiveEntryRow[];
}

export default function RecentEntriesCard({ entries }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent pending/approved entries</CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Nothing pending or approved right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guard</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Calculated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.guard_relation?.name ?? 'N/A'}</TableCell>
                    <TableCell>{entry.incentive_type?.name ?? 'N/A'}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyMWK(entry.final_amount)}
                    </TableCell>
                    <TableCell>
                      <IncentiveStatusBadge status={entry.status} />
                    </TableCell>
                    <TableCell className="text-gray-500 dark:text-gray-400">{formatDate(entry.calculated_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
