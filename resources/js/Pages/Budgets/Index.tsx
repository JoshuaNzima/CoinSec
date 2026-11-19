import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { formatCurrencyMWK, formatDateMW, formatDistanceToNow } from '@/Components/format';
import RequisitionsLayout from '@/Layouts/RequisitionsLayout';
import type { PageProps } from '@/types';
import QuickBudgetButton from '@/Components/Budgets/QuickBudgetButton';
import BudgetViewModal from '@/Components/Budgets/BudgetViewModal';
import { Card } from '@/Components/ui/card';
import { Pagination } from '@/Components/ui/Pagination';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import type { BudgetPaginator, BudgetRequestRecord } from '@/types/budgets';

type BudgetsIndexProps = PageProps<{
  budgets: BudgetPaginator;
  mode?: 'release' | 'mine' | string;
}>;

const statusConfig: Record<string, { color: string; icon: string; label: string }> = {
  pending_admin: {
    color:
      'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-500/20 dark:text-yellow-300 dark:border-yellow-500/40',
    icon: 'Clock',
    label: 'Pending Admin',
  },
  needs_revision: {
    color: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/40',
    icon: 'AlertCircle',
    label: 'Needs Revision',
  },
  pending_release: {
    color:
      'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:border-indigo-500/40',
    icon: 'Wallet',
    label: 'Pending Release',
  },
  released: {
    color:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-500/40',
    icon: 'CheckCircle',
    label: 'Released',
  },
};

export default function BudgetsIndex({ budgets, auth, mode: initialMode }: BudgetsIndexProps) {
  const roles = auth.user.roles ?? [];
  const isAdmin = roles.includes('admin') || roles.includes('super_admin');
  const isFinance = roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting'].includes(r));
  const [open, setOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const mode: 'release' | 'mine' = initialMode === 'mine' ? 'mine' : 'release';

  const getRequestedByLabel = (request: BudgetRequestRecord) => {
    const requester = typeof request.requested_by === 'number' ? request.requestedBy : request.requested_by;
    const name = requester?.name;
    if (name) return name;
    const id = typeof request.requested_by === 'number' ? request.requested_by : request.requested_by.id;
    return `User #${id}`;
  };

  return (
    <RequisitionsLayout title="Budgets">
      <Head title="Budgets" />
      <PageContainer>
        <PageHeader
          title="Budgets"
          description={
            isAdmin
              ? 'Review and route budget requests for approval or revision.'
              : isFinance
                ? mode === 'release'
                  ? 'Budget requests pending release.'
                  : 'Your submitted budget requests.'
                : 'Track your submitted budget requests and their status.'
          }
          actions={
            <>
              {isFinance && (
                <div className="inline-flex rounded-full bg-gray-100 p-1 dark:bg-gray-800">
                  <Link
                    href={safeRoute('budgets.index', { mode: 'release' })}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium sm:text-sm ${
                      mode === 'release'
                        ? 'bg-coin-700 text-white dark:bg-coin-600'
                        : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                    preserveScroll
                    preserveState
                  >
                    Needs Release
                  </Link>
                  <Link
                    href={safeRoute('budgets.index', { mode: 'mine' })}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium sm:text-sm ${
                      mode === 'mine'
                        ? 'bg-coin-700 text-white dark:bg-coin-600'
                        : 'text-gray-600 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700'
                    }`}
                    preserveScroll
                    preserveState
                  >
                    My Requests
                  </Link>
                </div>
              )}
              <QuickBudgetButton />
            </>
          }
        />

        <div className="bg-gray-900/70 border border-gray-700/70 rounded-xl shadow-sm overflow-hidden">
          <div className="p-3 sm:p-4 flex items-center justify-between border-b border-gray-800/80">
            <h2 className="text-sm font-medium text-gray-200">All budgets</h2>
            <span className="text-xs text-gray-500">
              {budgets.data.length} record{budgets.data.length === 1 ? '' : 's'}
            </span>
          </div>

          {budgets.data.length === 0 ? (
            <EmptyState title="No budgets found" description="Budget requests will appear here when available." />
          ) : (
            <div className="space-y-3 p-4">
              {budgets.data.map((b) => {
                const status = statusConfig[b.status] || statusConfig.pending_admin;
                return (
                  <Card
                    key={b.id}
                    className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setSelectedId(b.id);
                      setOpen(true);
                    }}
                  >
                    <div className="flex flex-col sm:flex-row">
                      {/* Left accent bar based on status */}
                      <div
                        className={`w-full sm:w-1.5 ${
                          b.status === 'released'
                            ? 'bg-emerald-500'
                            : b.status === 'needs_revision'
                              ? 'bg-red-500'
                              : b.status === 'pending_release'
                                ? 'bg-indigo-500'
                                : 'bg-yellow-500'
                        }`}
                      />

                      <div className="flex-1 p-4 sm:p-5">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{b.title}</h3>
                              <span className="text-xs text-gray-500 dark:text-gray-400">#{b.id}</span>
                              <Badge className={`${status.color} text-xs`}>
                                <IconMapper name={status.icon} size={12} className="mr-1 inline" />
                                {status.label}
                              </Badge>
                              {b.category && b.category !== 'general' && (
                                <span className="inline-flex items-center rounded-full bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                                  {b.category.replace('_', ' ')}
                                </span>
                              )}
                            </div>

                            {b.description && (
                              <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                                {b.description}
                              </p>
                            )}

                            {/* Info Row */}
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
                              {b.amount != null && (
                                <span className="flex items-center gap-1">
                                  <IconMapper name="DollarSign" size={14} className="text-amber-500" />
                                  <span className="font-medium text-gray-900 dark:text-gray-100">
                                    {formatCurrencyMWK(b.amount)}
                                  </span>
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <IconMapper name="User" size={14} />
                                {getRequestedByLabel(b)}
                              </span>
                              {b.created_at && (
                                <span className="flex items-center gap-1">
                                  <IconMapper name="Clock" size={14} />
                                  {formatDistanceToNow(b.created_at)}
                                </span>
                              )}
                              {b.needed_by && (
                                <span className="flex items-center gap-1">
                                  <IconMapper name="Calendar" size={14} className="text-blue-500" />
                                  Needed by {formatDateMW(undefined, b.needed_by)}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Right side: Actions */}
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedId(b.id);
                                setOpen(true);
                              }}
                            >
                              <IconMapper name="Eye" size={16} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
        <Pagination
          currentPage={budgets.current_page}
          lastPage={budgets.last_page}
          total={budgets.total}
          perPage={budgets.per_page}
          from={budgets.from ?? 0}
          to={budgets.to ?? 0}
          baseUrl={safeRoute('budgets.index')}
          filters={{ mode }}
        />
        <BudgetViewModal open={open} budgetId={selectedId} onClose={() => setOpen(false)} />
      </PageContainer>
    </RequisitionsLayout>
  );
}
