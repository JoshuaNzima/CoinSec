import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Pagination } from '@/Components/ui/Pagination';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import ContractFormDialog from './BusinessDev/ContractFormDialog';
import {
  contractExpiry,
  contractStatusMeta,
  formatContractRange,
  formatContractValue,
} from './BusinessDev/contractMeta';
import type { ClientOption, ContractFilters, ContractRow, ContractSummary, Paginated } from './BusinessDev/types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Contracts: what each client has signed, what it is worth and when it lapses.
 *
 * The status badge on every surface - the filter, the mobile card and the
 * desktop table - reads `contractStatusMeta`, because the desktop table
 * previously hardcoded red and so showed an active contract and an expired one
 * in the same colour.
 */

interface ContractsProps {
  contracts: Paginated<ContractRow>;
  filters: ContractFilters;
  summary: ContractSummary;
  clients: ClientOption[];
  statuses: string[];
}

type Props = PageProps & ContractsProps;

/** Sentinel for "no filter", because a native option cannot carry `''`. */
const ALL = '__all__';

/** Badge variant for a contract's remaining time. */
function expiryVariant(tone: 'neutral' | 'warning' | 'destructive') {
  if (tone === 'destructive') return 'destructive' as const;
  if (tone === 'warning') return 'warning' as const;

  return 'outline' as const;
}

export default function BusinessDevContracts() {
  const { auth, contracts, filters, summary, clients, statuses } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ContractRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ContractRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || ALL);

  const hasFilters = Boolean(filters.status || filters.search);

  const applyFilters = () => {
    router.get(
      safeRoute('admin.business-dev.contracts.index'),
      {
        search: search || undefined,
        status: status === ALL ? undefined : status,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    router.get(safeRoute('admin.business-dev.contracts.index'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.contracts.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const emptyTitle = hasFilters ? 'No contracts match these filters' : 'No contracts yet';
  const emptyDescription = hasFilters
    ? 'Clear the filters to see every contract on file.'
    : 'A contract records what a client has signed, for how long and for how much.';

  const emptyAction = hasFilters ? (
    <Button type="button" variant="outline" onClick={resetFilters}>
      Clear filters
    </Button>
  ) : (
    <Button type="button" onClick={() => setCreateOpen(true)}>
      <IconMapper name="Plus" size={16} className="mr-2" />
      New contract
    </Button>
  );

  return (
    <AuthenticatedLayout header="Contracts" user={auth.user}>
      <Head title="Contracts" />

      <PageContainer>
        <PageHeader
          title="Contracts"
          description="Client agreements, their value and their renewal dates."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New contract
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.business-dev')}>
                  <IconMapper name="Briefcase" size={16} className="mr-2" />
                  Business Dev
                </a>
              </Button>
            </>
          }
        />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="FileText" size={20} />}
            title="Total"
            value={summary.total || 0}
            subtitle="All contracts"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Active"
            value={summary.active || 0}
            subtitle="Currently in force"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="CalendarX" size={20} />}
            title="Expired"
            value={summary.expired || 0}
            subtitle="Past their end date"
            color="rose"
          />
          <StatCard
            icon={<IconMapper name="FilePen" size={20} />}
            title="Draft"
            value={summary.draft || 0}
            subtitle="Not yet signed"
            color="amber"
          />
        </StatGrid>

        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full space-y-1.5 sm:w-64">
                <Label htmlFor="contract-search">Search</Label>
                <Input
                  id="contract-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Title or client"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="contract-filter-status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="contract-filter-status" />
                  <SelectContent>
                    <SelectItem value={ALL}>All statuses</SelectItem>
                    {statuses.map((option) => (
                      <SelectItem key={option} value={option}>
                        {contractStatusMeta(option).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button type="button" onClick={applyFilters}>
                  Apply
                </Button>
                <Button type="button" variant="ghost" onClick={resetFilters} disabled={!hasFilters}>
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="FileText" size={20} className="text-coin-500" />
              All contracts
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {contracts.data.length === 0 ? (
              <EmptyState
                className="m-4"
                title={emptyTitle}
                description={emptyDescription}
                icon={<IconMapper name="FileText" size={28} />}
                action={emptyAction}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contracts.data.map((contract) => {
                    const statusMeta = contractStatusMeta(contract.status);
                    const expiry = contractExpiry(contract.end_date);

                    return (
                      <TableRow key={contract.id}>
                        <TableCell className="text-gray-700 dark:text-gray-200">
                          <span className="block max-w-[180px] truncate" title={contract.client_name ?? undefined}>
                            {contract.client_name || 'Unassigned'}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                          <span className="block max-w-xs truncate" title={contract.title}>
                            {contract.title}
                          </span>
                          {contract.contact_person ? (
                            <span className="block max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">
                              {contract.contact_person}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-gray-700 dark:text-gray-200">
                          {formatContractValue(contract.value)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                          <span className="block">{formatContractRange(contract)}</span>
                          {expiry ? (
                            <Badge variant={expiryVariant(expiry.tone)} className="mt-1">
                              {expiry.label}
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs">
                            <button
                              type="button"
                              onClick={() => setEditing(contract)}
                              className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(contract)}
                              className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                            >
                              Delete
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}

            <Pagination
              currentPage={contracts.current_page}
              lastPage={contracts.last_page}
              total={contracts.total}
              perPage={contracts.per_page}
              from={contracts.from ?? 0}
              to={contracts.to ?? 0}
              baseUrl={safeRoute('admin.business-dev.contracts.index')}
              filters={{
                search: filters.search || undefined,
                status: filters.status || undefined,
              }}
            />
          </CardContent>
        </Card>
      </PageContainer>

      <ContractFormDialog open={createOpen} onOpenChange={setCreateOpen} clients={clients} statuses={statuses} />

      {editing ? (
        <ContractFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          clients={clients}
          statuses={statuses}
          contract={editing}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Delete contract ${pendingDelete?.title ?? ''}?`}
        description="The contract record is removed. The client it belongs to is not affected."
        confirmLabel="Delete contract"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
