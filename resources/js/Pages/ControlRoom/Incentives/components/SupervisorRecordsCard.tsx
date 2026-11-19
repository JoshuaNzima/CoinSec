import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Pagination } from '@/Components/ui/Pagination';
import { formatCurrencyMWK } from '@/Components/format';
import { MONTH_NAMES, formatDate, formatPeriodRange, paginatorRange } from '../incentiveDisplay';
import { toQueryRecord } from '../incentiveFilters';
import { incentiveRoutes } from '../incentiveRoutes';
import IncentiveStatusBadge from './IncentiveStatusBadge';
import type { IncentivePaginator, SupervisorRecordRow, SupervisorServerFilters } from '../incentiveTypes';

// ===================================================================
// Supervisor records card (master Wave 3.1, Control Room)
// ===================================================================
// One row per supervisor per month: base, performance bonus, deductions, net.
// The old markup formatted the bonus as `+{currency}` and the deductions as
// `-{currency}` unconditionally, so a zero row read "+MWK 0.00" and "-MWK 0.00"
// - a minus in front of nothing. Both now print an em dash at zero.
// ===================================================================

interface Props {
  records: IncentivePaginator<SupervisorRecordRow>;
  filters: SupervisorServerFilters;
}

export default function SupervisorRecordsCard({ records, filters }: Props) {
  const range = paginatorRange(records);
  const monthName = MONTH_NAMES[Number(filters.month) - 1] ?? `Month ${filters.month}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {monthName} {filters.year} records ({records.total} total)
        </CardTitle>
      </CardHeader>
      <CardContent>
        {records.data.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No supervisor incentive records for this period.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supervisor</TableHead>
                  <TableHead className="text-right">Base</TableHead>
                  <TableHead className="text-right">Bonus</TableHead>
                  <TableHead className="text-right">Deductions</TableHead>
                  <TableHead className="text-right">Net</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dates</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.data.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>
                      <div className="font-medium">{record.guard_relation?.name ?? '—'}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {[record.guard_relation?.employee_id, record.guard_relation?.position]
                          .filter(Boolean)
                          .join(' - ')}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">{formatCurrencyMWK(record.base_amount)}</TableCell>
                    <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                      {record.performance_bonus > 0 ? `+${formatCurrencyMWK(record.performance_bonus)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right text-red-700 dark:text-red-400">
                      {record.total_deductions > 0 ? `-${formatCurrencyMWK(record.total_deductions)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right font-bold text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyMWK(record.net_amount)}
                    </TableCell>
                    <TableCell>
                      <IncentiveStatusBadge status={record.status} />
                    </TableCell>
                    <TableCell className="text-xs text-gray-500 dark:text-gray-400">
                      <div>Period: {formatPeriodRange(record.period_start, record.period_end)}</div>
                      {record.calculated_at ? <div>Calc: {formatDate(record.calculated_at)}</div> : null}
                      {record.approved_at ? <div>Appr: {formatDate(record.approved_at)}</div> : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          currentPage={records.current_page}
          lastPage={records.last_page}
          total={records.total}
          perPage={records.per_page}
          from={range.from}
          to={range.to}
          baseUrl={incentiveRoutes.supervisor()}
          filters={toQueryRecord({ ...filters })}
        />
      </CardContent>
    </Card>
  );
}
