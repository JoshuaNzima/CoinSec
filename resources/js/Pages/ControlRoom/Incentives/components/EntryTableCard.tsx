import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Pagination } from '@/Components/ui/Pagination';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { formatDate, formatPeriodRange, paginatorRange } from '../incentiveDisplay';
import { entryExportUrl, toQueryRecord } from '../incentiveFilters';
import { incentiveRoutes } from '../incentiveRoutes';
import IncentiveStatusBadge from './IncentiveStatusBadge';
import type { EntryServerFilters, IncentiveEntryRow, IncentivePaginator } from '../incentiveTypes';

// ===================================================================
// Entries table card (master Wave 3.1, Control Room)
// ===================================================================
// The nine-column table the old page rendered as raw `<table>` markup. The
// shared `Table` primitives carry the surface, border and hover tokens in both
// themes, so this file names no colours for the table itself.
//
// Two figures were wrong on the old markup and are fixed here: the paginator
// was told `perPage={20}` as a literal instead of the payload's `per_page`, so
// a changed page size would have printed the wrong range; and the export button
// opened `entries?export=csv`, which the controller ignored - it re-rendered
// this same page in a new tab. The controller now streams the CSV.
// ===================================================================

interface Props {
  entries: IncentivePaginator<IncentiveEntryRow>;
  filters: EntryServerFilters;
}

export default function EntryTableCard({ entries, filters }: Props) {
  const range = paginatorRange(entries);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle>Entries ({entries.total} total)</CardTitle>
        <div className="flex gap-2">
          <Link href={incentiveRoutes.index()}>
            <Button variant="outline">
              <IconMapper name="arrow-left" size={16} className="mr-2" />
              Dashboard
            </Button>
          </Link>
          <Button variant="outline" onClick={() => window.open(entryExportUrl(filters), '_blank')}>
            <IconMapper name="download" size={16} className="mr-2" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {entries.data.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No incentive entries match these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Guard</TableHead>
                  <TableHead>Incentive type</TableHead>
                  <TableHead>Rule</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Calculated</TableHead>
                  <TableHead className="text-right">Final</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dates</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.data.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <div className="font-medium">{entry.guard_relation?.name ?? 'N/A'}</div>
                      {entry.guard_relation?.employee_id ? (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {entry.guard_relation.employee_id}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {entry.incentive_type?.name ?? 'N/A'}
                      {entry.incentive_type?.category ? (
                        <div className="text-xs text-gray-500 dark:text-gray-400">{entry.incentive_type.category}</div>
                      ) : null}
                    </TableCell>
                    <TableCell>{entry.incentive_rule?.name ?? '-'}</TableCell>
                    <TableCell className="text-xs">{formatPeriodRange(entry.period_start, entry.period_end)}</TableCell>
                    <TableCell className="text-right">{formatCurrencyMWK(entry.base_amount)}</TableCell>
                    <TableCell className="text-right">{formatCurrencyMWK(entry.calculated_amount)}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyMWK(entry.final_amount)}
                    </TableCell>
                    <TableCell>
                      <IncentiveStatusBadge status={entry.status} />
                    </TableCell>
                    <TableCell className="text-xs text-gray-500 dark:text-gray-400">
                      <div>Calc: {formatDate(entry.calculated_at)}</div>
                      {entry.approved_at ? <div>Appr: {formatDate(entry.approved_at)}</div> : null}
                      {entry.paid_at ? <div>Paid: {formatDate(entry.paid_at)}</div> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          currentPage={entries.current_page}
          lastPage={entries.last_page}
          total={entries.total}
          perPage={entries.per_page}
          from={range.from}
          to={range.to}
          baseUrl={incentiveRoutes.entries()}
          filters={toQueryRecord({ ...filters })}
        />
      </CardContent>
    </Card>
  );
}
