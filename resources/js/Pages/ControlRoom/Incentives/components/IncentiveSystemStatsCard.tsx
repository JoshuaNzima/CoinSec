import { Link } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { incentiveRoutes } from '../incentiveRoutes';
import type { IncentiveSystemStats } from '../incentiveTypes';

// ===================================================================
// Incentive system stats card (master Wave 3.1, Control Room)
// ===================================================================
// The four KPI tiles and the two summary blocks the old page hand-coloured as
// `bg-blue-50 ... text-blue-600` divs. They are `StatCard`s now, which is the
// standard's rule for a KPI row (S2, contract 3.3.1) and which brings the
// dark-mode leg and the animated counter with them.
// ===================================================================

interface Props {
  stats: IncentiveSystemStats;
}

export default function IncentiveSystemStatsCard({ stats }: Props) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <IconMapper name="settings" size={20} className="text-blue-500" />
          Incentive system
        </CardTitle>
      </CardHeader>
      <CardContent>
        <StatGrid className="mb-6">
          <StatCard
            icon={<IconMapper name="award" size={20} />}
            title="Active types"
            value={stats.total_types}
            subtitle="Incentive types in use"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="calculator" size={20} />}
            title="Active rules"
            value={stats.total_rules}
            subtitle="Rules that award an amount"
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="clock" size={20} />}
            title="Pending entries"
            value={stats.pending_entries}
            subtitle="Awaiting approval"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="wallet" size={20} />}
            title="Pending amount"
            value={stats.pending_amount}
            subtitle="Pending plus approved"
            color="emerald"
            isCurrency
          />
        </StatGrid>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
            <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Entry status</h4>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-gray-400">Pending</dt>
                <dd className="font-medium text-amber-700 dark:text-amber-300">{stats.pending_entries}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-gray-400">Approved</dt>
                <dd className="font-medium text-blue-700 dark:text-blue-300">{stats.approved_entries}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-gray-400">Paid</dt>
                <dd className="font-medium text-emerald-700 dark:text-emerald-300">{stats.paid_entries}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
            <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Amount summary</h4>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-gray-400">Pending/approved</dt>
                <dd className="font-medium text-amber-700 dark:text-amber-300">
                  {formatCurrencyMWK(stats.pending_amount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-gray-600 dark:text-gray-400">Paid (month to date)</dt>
                <dd className="font-medium text-emerald-700 dark:text-emerald-300">
                  {formatCurrencyMWK(stats.paid_amount_mtd)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center justify-center rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900/50">
            <Link href={incentiveRoutes.entries()} className="w-full">
              <Button variant="outline" className="w-full">
                <IconMapper name="arrow-right" size={16} className="mr-2" />
                View all entries
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
