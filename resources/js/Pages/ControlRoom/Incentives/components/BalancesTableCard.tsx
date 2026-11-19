import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { Pagination } from '@/Components/ui/Pagination';
import { formatCurrencyMWK } from '@/Components/format';
import { paginatorRange } from '../incentiveDisplay';
import { toQueryRecord } from '../incentiveFilters';
import { incentiveRoutes } from '../incentiveRoutes';
import BalanceStatusBadge from './BalanceStatusBadge';
import type { BalancePeriod, IncentivePaginator, SupervisorBalanceRow } from '../incentiveTypes';

// ===================================================================
// Balances table card (master Wave 3.1, Control Room)
// ===================================================================
// Every supervisor's balance for one month. Three things changed with the
// rebuild beyond the palette: the empty case says so instead of rendering a
// header row over nothing; the role column falls back to an em dash for a guard
// with no `employee_role` rather than the string "N/A" mixed into a column of
// roles; and a zero deduction prints an em dash rather than "-MWK 0.00".
// ===================================================================

interface Props {
  balances: IncentivePaginator<SupervisorBalanceRow>;
  filters: BalancePeriod;
}

export default function BalancesTableCard({ balances, filters }: Props) {
  const range = paginatorRange(balances);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Individual balances</CardTitle>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Each supervisor's or sergeant's incentive balance for the period.
        </p>
      </CardHeader>
      <CardContent>
        {balances.data.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
            No balances recorded for this period.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Base amount</TableHead>
                  <TableHead className="text-right">Deductions</TableHead>
                  <TableHead className="text-right">Current balance</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {balances.data.map((balance) => (
                  <TableRow key={balance.id}>
                    <TableCell className="font-medium">{balance.guard_relation?.name ?? '—'}</TableCell>
                    <TableCell className="capitalize text-gray-600 dark:text-gray-400">
                      {balance.guard_relation?.employee_role
                        ? balance.guard_relation.employee_role.replace('_', ' ')
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyMWK(balance.base_amount)}
                    </TableCell>
                    <TableCell className="text-right text-red-700 dark:text-red-400">
                      {balance.total_deductions > 0 ? `-${formatCurrencyMWK(balance.total_deductions)}` : '—'}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrencyMWK(balance.current_balance)}
                    </TableCell>
                    <TableCell>
                      <BalanceStatusBadge status={balance.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <Pagination
          currentPage={balances.current_page}
          lastPage={balances.last_page}
          total={balances.total}
          perPage={balances.per_page}
          from={range.from}
          to={range.to}
          baseUrl={incentiveRoutes.supervisorBalances()}
          filters={toQueryRecord({ year: filters.year, month: filters.month })}
        />
      </CardContent>
    </Card>
  );
}
