import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import EmptyState from '@/Components/ui/empty-state';
import Modal from '@/Components/Modal';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Pagination } from '@/Components/ui/Pagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/Components/ui/table';
import { showAlert, showConfirm } from '@/Components/ui/dialog-service';
import { safeRoute } from '@/utils/route';
import UserManagementTabs from './UserManagementTabs';



interface ClientUser {
  id: number;
  name: string;
  email: string;
  phone?: string;
  status: string;
  created_at: string;
  clients: Array<{ id: number; name: string; status: string }>;
}

interface Client {
  id: number;
  name: string;
  status: string;
}

interface Filters {
  search?: string;
  per_page?: number | string;
  status?: string;
  client_id?: number | string;
}

export interface ClientUsersPanelProps {
  users: {
    data: ClientUser[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: Filters;
  clients: Client[];
  availableClients: Client[];
}

const fieldClassName =
  'mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm shadow-black/5 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none';

export default function ClientUsersPanel({ users, filters, clients, availableClients }: ClientUsersPanelProps) {
  const [search, setSearch] = useState(filters.search || '');
  const [statusFilter, setStatusFilter] = useState(filters.status || '');
  const [clientFilter, setClientFilter] = useState(filters.client_id || '');
  const [perPage, setPerPage] = useState(Number(filters.per_page || 20));
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const {
    data: formData,
    setData,
    post,
    processing,
    reset,
    errors,
  } = useForm({
    client_id: '',
    name: '',
    email: '',
    phone: '',
    client_role: 'contact' as 'primary' | 'contact' | 'viewer',
  });

  const handleSearch = () => {
    router.get(
      safeRoute('admin.users.index'),
      {
        type: 'clients',
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        client_id: clientFilter || undefined,
        per_page: perPage,
        page: 1,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('admin.client-users.store'), {
      onSuccess: () => {
        reset();
        setShowAddModal(false);
        router.reload({ only: ['users', 'availableClients'] });
      },
    });
  };

  const toggleStatus = async (user: ClientUser) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    const actionText = newStatus === 'active' ? 'activate' : 'deactivate';

    if (!await showConfirm(`Are you sure you want to ${actionText} "${user.name}"?`)) return;

    setLoadingId(user.id);
    try {
      const response = await fetch(safeRoute('admin.client-users.toggle-status', { user: user.id }), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json();
      if (data.success) {
        router.reload({ only: ['users'] });
      } else {
        await showAlert(data.message || 'Failed to update status.');
      }
    } catch (e) {
      await showAlert('Failed to update status.');
    } finally {
      setLoadingId(null);
    }
  };

  const sendResetLink = async (user: ClientUser) => {
    if (!await showConfirm(`Send password reset email to "${user.name}" at ${user.email}?`)) return;

    setLoadingId(user.id);
    try {
      const response = await fetch(safeRoute('admin.client-users.send-reset-link', { user: user.id }), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
        },
      });

      const data = await response.json();
      if (data.success) {
        await showAlert(data.message);
      } else {
        await showAlert(data.message || 'Failed to send reset email.');
      }
    } catch (e) {
      await showAlert('Failed to send reset email.');
    } finally {
      setLoadingId(null);
    }
  };

  const deleteUser = async (user: ClientUser) => {
    if (!await showConfirm(`Are you sure you want to delete "${user.name}"? This action cannot be undone.`)) return;

    setLoadingId(user.id);
    try {
      const response = await fetch(safeRoute('admin.client-users.destroy', { user: user.id }), {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
        },
      });

      const data = await response.json();
      if (data.success) {
        router.reload({ only: ['users', 'availableClients'] });
      } else {
        await showAlert(data.message || 'Failed to delete user.');
      }
    } catch (e) {
      await showAlert('Failed to delete user.');
    } finally {
      setLoadingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    return status === 'active' ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>;
  };

  return (
    <AuthenticatedLayout header="User Management">
      <Head title="User Management" />
      <PageContainer>
        <PageHeader
          title="User Management"
          description="Manage client portal accounts and access."
          actions={
            <Button type="button" onClick={() => setShowAddModal(true)}>
              <IconMapper name="Plus" size={16} className="mr-2" />
              Add client user
            </Button>
          }
        />
        <UserManagementTabs current="clients" isSuperAdmin />

        <StatGrid columns={3}>
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Client accounts"
            value={users.total}
            subtitle="Matching current filters"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="UserCheck" size={20} />}
            title="Active"
            value={users.data.filter((user) => user.status === 'active').length}
            subtitle="On this page"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="Building2" size={20} />}
            title="Available clients"
            value={availableClients.length}
            subtitle="Active clients for new accounts"
            color="purple"
          />
        </StatGrid>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="SlidersHorizontal" size={20} className="text-coin-500" />
              Find client accounts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="min-w-0 flex-1">
                <label htmlFor="client-user-search" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Search users
                </label>
                <div className="relative">
                  <IconMapper name="Search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="client-user-search"
                    type="search"
                    placeholder="Name, email or phone"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={handleKeyPress}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="w-full sm:w-auto">
                <label htmlFor="client-user-status" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Status
                </label>
                <select
                  id="client-user-status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm shadow-black/5 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none sm:min-w-36"
                >
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="w-full sm:w-auto">
                <label htmlFor="client-user-client" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Client
                </label>
                <select
                  id="client-user-client"
                  value={clientFilter}
                  onChange={(event) => setClientFilter(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm shadow-black/5 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none sm:min-w-48"
                >
                  <option value="">All clients</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>{client.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="button" onClick={handleSearch}>
                  <IconMapper name="Search" size={16} className="mr-2" />
                  Search
                </Button>
                {(search || statusFilter || clientFilter) && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('');
                      setClientFilter('');
                      router.get(safeRoute('admin.users.index'), { type: 'clients', per_page: perPage }, { preserveState: true, preserveScroll: true });
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="flex flex-col gap-3 border-b border-gray-200 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="ContactRound" size={20} className="text-coin-500" />
                Client directory
              </CardTitle>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {users.from ?? 0}–{users.to ?? 0} of {users.total} accounts
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              Rows
              <select
                value={String(perPage)}
                onChange={(event) => {
                  const nextPerPage = Number(event.target.value);
                  setPerPage(nextPerPage);
                  router.get(
                    safeRoute('admin.users.index'),
                    {
                      type: 'clients',
                      search: search.trim() || undefined,
                      status: statusFilter || undefined,
                      client_id: clientFilter || undefined,
                      per_page: nextPerPage,
                      page: 1,
                    },
                    { preserveState: true, preserveScroll: true },
                  );
                }}
                className="h-9 rounded-lg border border-gray-200 bg-white px-2.5 text-sm text-gray-900 shadow-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
              >
                {[10, 20, 50, 100].map((count) => (
                  <option key={count} value={count}>{count}</option>
                ))}
              </select>
              per page
            </label>
          </CardHeader>
          {users.data.length === 0 ? (
            <CardContent>
              <EmptyState
                title={search || statusFilter || clientFilter ? 'No client accounts match these filters' : 'No client accounts yet'}
                description={search || statusFilter || clientFilter ? 'Try broadening the search or clearing the filters.' : 'Create a client account to provide portal access.'}
                icon={<IconMapper name="Users" size={28} />}
                action={
                  search || statusFilter || clientFilter ? (
                    <Button type="button" variant="outline" onClick={() => {
                      setSearch('');
                      setStatusFilter('');
                      setClientFilter('');
                      router.get(safeRoute('admin.users.index'), { type: 'clients', per_page: perPage }, { preserveState: true, preserveScroll: true });
                    }}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button type="button" onClick={() => setShowAddModal(true)}>
                      <IconMapper name="Plus" size={16} className="mr-2" />
                      Add client user
                    </Button>
                  )
                }
              />
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Client access</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.data.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex min-w-56 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coin-100 text-sm font-bold text-coin-800 dark:bg-coin-900/40 dark:text-coin-200">
                          {user.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900 dark:text-gray-100">{user.name}</p>
                          <p className="truncate text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                          {user.phone && <p className="text-xs text-gray-500 dark:text-gray-400">{user.phone}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-40 flex-wrap items-center gap-2">
                        {user.clients.length > 0 ? user.clients.map((client) => (
                          <Badge key={client.id} variant={client.status === 'active' ? 'outline' : 'secondary'}>
                            {client.name}
                          </Badge>
                        )) : <span className="text-sm text-gray-500 dark:text-gray-400">No client linked</span>}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(user.status)}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Send password reset link to ${user.name}`}
                          title="Send password reset email"
                          onClick={() => sendResetLink(user)}
                          disabled={loadingId === user.id}
                          className="touch-target-min"
                        >
                          <IconMapper name="Mail" size={16} />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`${user.status === 'active' ? 'Deactivate' : 'Activate'} ${user.name}`}
                          title={user.status === 'active' ? 'Deactivate' : 'Activate'}
                          onClick={() => toggleStatus(user)}
                          disabled={loadingId === user.id}
                          className={`touch-target-min ${user.status === 'active' ? 'text-amber-600 hover:text-amber-700' : 'text-emerald-600 hover:text-emerald-700'}`}
                        >
                          <IconMapper name={user.status === 'active' ? 'UserX' : 'UserCheck'} size={16} />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${user.name}`}
                          title="Delete user"
                          onClick={() => deleteUser(user)}
                          disabled={loadingId === user.id}
                          className="touch-target-min text-red-600 hover:text-red-700"
                        >
                          <IconMapper name="Trash2" size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pagination
            currentPage={users.current_page}
            lastPage={users.last_page}
            total={users.total}
            perPage={users.per_page}
            from={users.from}
            to={users.to}
            baseUrl={safeRoute('admin.users.index')}
            filters={{
              type: 'clients',
              search: search.trim() || undefined,
              status: statusFilter || undefined,
              client_id: clientFilter || undefined,
              per_page: perPage,
            }}
          />
        </Card>

      {/* Add Client User Modal */}
      <Modal show={showAddModal} onClose={() => !processing && setShowAddModal(false)}>
        <div className="bg-white dark:bg-gray-950 rounded-xl p-6 max-w-lg w-full mx-auto">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Add Client User</h2>

          {availableClients.length === 0 ? (
            <div className="text-center py-6">
              <IconMapper name="Info" size={48} className="mx-auto text-gray-400 mb-3" />
              <p className="text-gray-600 dark:text-gray-400">No active clients available. Create a client first.</p>
              <Button variant="outline" onClick={() => setShowAddModal(false)} className="mt-4">
                Close
              </Button>
            </div>
          ) : (
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Client *</label>
                <select
                  value={formData.client_id}
                  onChange={(e) => setData('client_id', e.target.value)}
                  className={fieldClassName}
                  required
                >
                  <option value="">Select a client</option>
                  {availableClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.client_id && <p className="text-red-600 text-sm mt-1">{errors.client_id}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setData('name', e.target.value)}
                  className={fieldClassName}
                  required
                />
                {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setData('email', e.target.value)}
                  className={fieldClassName}
                  required
                />
                {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setData('phone', e.target.value)}
                  className={fieldClassName}
                />
                {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">Role</label>
                <select
                  value={formData.client_role}
                  onChange={(e) => setData('client_role', e.target.value as 'primary' | 'contact' | 'viewer')}
                  className={fieldClassName}
                >
                  <option value="primary">Primary Contact (Full Access)</option>
                  <option value="contact">Contact (Standard Access)</option>
                  <option value="viewer">Viewer (Read Only)</option>
                </select>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  A password reset email will be sent to set their password.
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={processing} className="flex-1">
                  {processing ? 'Creating...' : 'Create User'}
                </Button>
                <Button type="button" variant="outline" onClick={() => !processing && setShowAddModal(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      </Modal>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
