import React, { type FormEvent, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK, formatDateMW } from '@/Components/format';
import { Card, CardContent } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import { safeRoute } from '@/utils/route';

interface RequisitionItem {
  id: number;
  description: string;
  quantity: number | string;
  unit_price: number | string | null;
  amount: number | string;
  status: string;
}

interface RequisitionRow {
  id: number;
  budget_id: number | null;
  budget: { id: number; name: string } | null;
  title: string;
  category: string | null;
  description: string | null;
  amount: number | string | null;
  status: string;
  needed_by: string | null;
  created_at: string;
  archived_at: string | null;
  requestedBy: { id: number; name: string } | null;
  approvedBy: { id: number; name: string } | null;
  disbursedBy: { id: number; name: string } | null;
  batch: { id: number; status: string } | null;
  items: RequisitionItem[];
}

interface Paginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from: number | null;
  to: number | null;
}

interface Props {
  requisitions: Paginator<RequisitionRow>;
  filters: { search: string; status: string; archived: string };
}

const statuses = ['pending_admin', 'needs_revision', 'pending_disbursement', 'pending_funding', 'disbursed', 'expired'];

const humanize = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function FinanceRequisitionsIndex({ requisitions, filters }: Props) {
  const [search, setSearch] = useState(filters.search);
  const [status, setStatus] = useState(filters.status);
  const [archived, setArchived] = useState(filters.archived);

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    router.get(
      safeRoute('finance.requisitions.index'),
      { search, status, archived },
      { preserveState: true, replace: true },
    );
  };

  return (
    <AuthenticatedLayout header="Requisitions">
      <Head title="Requisitions" />
      <PageContainer>
        <PageHeader
          title="All Requisitions"
          description="Read-only view of requisitions across workflow stages, including archived requests."
          actions={
            <div className="inline-flex rounded-full bg-gray-100 p-1 dark:bg-gray-800/40">
              <Link
                href={safeRoute('finance.requisitions.index', { mode: 'all' })}
                className="rounded-full bg-coin-700 px-3 py-1.5 text-xs font-medium text-white sm:text-sm dark:bg-coin-600"
                preserveScroll
                preserveState
              >
                All Requisitions
              </Link>
              <Link
                href={safeRoute('finance.requisitions.index', { mode: 'mine' })}
                className="rounded-full px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700/60 sm:text-sm"
                preserveScroll
                preserveState
              >
                My Requisitions
              </Link>
            </div>
          }
        />

        <form
          onSubmit={applyFilters}
          className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 sm:col-span-2">
            Search requests or requesters
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              maxLength={100}
            />
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Workflow status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            >
              <option value="">All statuses</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {humanize(value)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Archive
            <select
              value={archived}
              onChange={(event) => setArchived(event.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
            >
              <option value="">All requests</option>
              <option value="no">Active</option>
              <option value="yes">Archived</option>
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
            >
              Apply filters
            </button>
          </div>
        </form>

        {requisitions.data.length === 0 ? (
          <EmptyState
            title="No requisitions found"
            description="Try changing the status, archive, or search filters."
            variant="card"
          />
        ) : (
          <div className="space-y-3">
            {requisitions.data.map((requisition) => (
              <Card key={requisition.id}>
                <CardContent className="space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words text-base font-semibold text-gray-900 dark:text-gray-100">
                          {requisition.title}
                        </h2>
                        <span className="rounded-full bg-coin-100 px-2.5 py-1 text-xs font-medium text-coin-800 dark:bg-coin-500/20 dark:text-coin-200">
                          {humanize(requisition.status)}
                        </span>
                        {requisition.archived_at && (
                          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-200">
                            Archived
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                        Request #{requisition.id}
                        {requisition.category ? ` · ${humanize(requisition.category)}` : ''}
                        {` · Submitted ${formatDateMW('en-MW', requisition.created_at)}`}
                      </p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <div className="text-xs text-gray-500 dark:text-gray-400">Requested amount</div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(Number(requisition.amount ?? 0))}
                      </div>
                    </div>
                  </div>

                  {requisition.description && (
                    <p className="whitespace-pre-line break-words text-sm text-gray-700 dark:text-gray-300">
                      {requisition.description}
                    </p>
                  )}

                  <dl className="grid grid-cols-1 gap-3 border-t border-gray-200 pt-3 text-sm dark:border-gray-800 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-gray-500 dark:text-gray-400">Requested by</dt>
                      <dd className="font-medium text-gray-900 dark:text-gray-100">
                        {requisition.requestedBy?.name ?? 'Unknown user'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-500 dark:text-gray-400">Budget</dt>
                      <dd className="font-medium text-gray-900 dark:text-gray-100">
                        {requisition.budget?.name ?? 'Unassigned'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-500 dark:text-gray-400">Needed by</dt>
                      <dd className="font-medium text-gray-900 dark:text-gray-100">
                        {requisition.needed_by ? formatDateMW('en-MW', requisition.needed_by) : 'Not specified'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-500 dark:text-gray-400">Approved by</dt>
                      <dd className="font-medium text-gray-900 dark:text-gray-100">
                        {requisition.approvedBy?.name ?? 'Not approved'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-gray-500 dark:text-gray-400">Disbursed by</dt>
                      <dd className="font-medium text-gray-900 dark:text-gray-100">
                        {requisition.disbursedBy?.name ?? 'Not disbursed'}
                      </dd>
                    </div>
                  </dl>

                  {requisition.items.length > 0 && (
                    <div className="border-t border-gray-200 pt-3 dark:border-gray-800">
                      <h3 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Line items</h3>
                      <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                        {requisition.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                          >
                            <span className="break-words text-gray-800 dark:text-gray-200">
                              {item.description} · {Number(item.quantity)} ×{' '}
                              {formatCurrencyMWK(Number(item.unit_price ?? 0))}
                              <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                {humanize(item.status)}
                              </span>
                            </span>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {formatCurrencyMWK(Number(item.amount))}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            <Pagination
              currentPage={requisitions.current_page}
              lastPage={requisitions.last_page}
              total={requisitions.total}
              perPage={requisitions.per_page}
              from={requisitions.from ?? 0}
              to={requisitions.to ?? 0}
              baseUrl={safeRoute('finance.requisitions.index')}
              filters={filters}
            />
          </div>
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
