import React from 'react';
import { safeRoute } from '@/utils/route';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK } from '@/Components/format';
import IconMapper from '@/Components/IconMapper';
import Pagination from '@/Components/Pagination';
import ReconciliationTable from '@/Components/Finance/Reconciliation/ReconciliationTable';
import OverrideModal from '@/Components/Finance/Reconciliation/OverrideModal';
import type {
  PaginatedPayments,
  ReconciliationFilters,
  ReconciliationPayment,
  ReconciliationSummary,
} from '@/Components/Finance/Reconciliation/types';
import { Card, CardContent } from '@/Components/ui/card';
import { StatCard } from '@/Components/ui/StatCard';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

interface Props {
  payments: PaginatedPayments;
  summary: ReconciliationSummary;
  gateways: string[];
  filters: ReconciliationFilters;
}

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'success', label: 'Settled' },
  { value: 'all', label: 'All' },
];

export default function ReconciliationIndex({ payments, summary, gateways, filters }: Props) {
  const [search, setSearch] = React.useState(filters.search ?? '');
  const [busyId, setBusyId] = React.useState<number | null>(null);

  const [overridePayment, setOverridePayment] = React.useState<ReconciliationPayment | null>(null);
  const [overrideMode, setOverrideMode] = React.useState<'paid' | 'failed'>('paid');
  const [overrideProcessing, setOverrideProcessing] = React.useState(false);

  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyFilters = React.useCallback(
    (next: Partial<ReconciliationFilters>) => {
      router.get(
        safeRoute('finance.reconciliation.index'),
        {
          status: next.status ?? filters.status,
          gateway: next.gateway ?? filters.gateway,
          search: next.search ?? filters.search,
        },
        { preserveState: true, preserveScroll: true, replace: true },
      );
    },
    [filters.status, filters.gateway, filters.search],
  );

  const handleSearchChange = (value: string) => {
    setSearch(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      applyFilters({ search: value });
    }, 350);
  };

  React.useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleVerify = (payment: ReconciliationPayment) => {
    setBusyId(payment.id);
    router.post(
      safeRoute('finance.reconciliation.verify', payment.id),
      {},
      {
        preserveScroll: true,
        onFinish: () => setBusyId(null),
      },
    );
  };

  const openOverride = (payment: ReconciliationPayment, mode: 'paid' | 'failed') => {
    setOverridePayment(payment);
    setOverrideMode(mode);
  };

  const confirmOverride = (reason: string) => {
    if (!overridePayment) {
      return;
    }

    const routeName =
      overrideMode === 'paid' ? 'finance.reconciliation.mark-paid' : 'finance.reconciliation.mark-failed';

    setOverrideProcessing(true);
    setBusyId(overridePayment.id);

    router.post(
      safeRoute(routeName, overridePayment.id),
      { reason },
      {
        preserveScroll: true,
        onFinish: () => {
          setOverrideProcessing(false);
          setBusyId(null);
          setOverridePayment(null);
        },
      },
    );
  };

  const goToPage = (page: number) => {
    router.get(
      safeRoute('finance.reconciliation.index'),
      {
        status: filters.status,
        gateway: filters.gateway,
        search: filters.search,
        page,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  return (
    <AuthenticatedLayout header="Payment Reconciliation">
      <Head title="Payment Reconciliation" />
      <PageContainer>
        <PageHeader
          title="Payment reconciliation"
          description="Review gateway payments that are pending or failed, re-verify them, or record a manual decision."
        />

        <StatGrid>
          <StatCard
            icon={<IconMapper name="Clock3" size={20} />}
            title="Pending"
            value={summary.pending}
            subtitle="Awaiting gateway confirmation"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Wallet" size={20} />}
            title="Pending value"
            value={summary.pending_amount}
            subtitle="Value awaiting confirmation"
            color="blue"
            isCurrency
          />
          <StatCard
            icon={<IconMapper name="CircleX" size={20} />}
            title="Failed"
            value={summary.failed}
            subtitle="Payments marked failed"
            color="red"
          />
          <StatCard
            icon={<IconMapper name="CircleDollarSign" size={20} />}
            title="Failed value"
            value={summary.failed_amount}
            subtitle="Value marked failed"
            color="slate"
            isCurrency
          />
        </StatGrid>

        {/* Filters */}
        <Card>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Status</label>
              <select
                value={filters.status}
                onChange={(e) => applyFilters({ status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-coin-500"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Gateway</label>
              <select
                value={filters.gateway}
                onChange={(e) => applyFilters({ gateway: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-coin-500"
              >
                <option value="all">All gateways</option>
                {gateways.map((gateway) => (
                  <option key={gateway} value={gateway}>
                    {gateway}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Search</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Invoice number, client or reference"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-coin-500"
              />
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card className="overflow-hidden">
          <ReconciliationTable
            payments={payments.data}
            busyId={busyId}
            onVerify={handleVerify}
            onOverride={openOverride}
          />

          {payments.last_page > 1 && (
            <Pagination currentPage={payments.current_page} totalPages={payments.last_page} onPageChange={goToPage} />
          )}
        </Card>

        <OverrideModal
          open={overridePayment !== null}
          mode={overrideMode}
          payment={overridePayment}
          processing={overrideProcessing}
          onCancel={() => setOverridePayment(null)}
          onConfirm={confirmOverride}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
