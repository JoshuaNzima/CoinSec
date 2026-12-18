import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout'
import IconMapper from '@/Components/IconMapper';
import useNotification from '@/Providers/useNotifications';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import EmptyState from '@/Components/ui/empty-state';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import { safeRoute } from '@/utils/route';
import CreateUserModal from '@/Components/Admin/Users/CreateUserModal';
import EditUserModal from '@/Components/Admin/Users/EditUserModal';
import UserDetailsModal from '@/Components/Users/UserDetailsModal';
import {
  Client,
  CreateUserForm,
  EditUserForm,
  Role,
  Zone,
} from '@/Components/Admin/Users/types';
import { showConfirm } from '@/Components/ui/dialog-service';
import ClientUsersPanel, { type ClientUsersPanelProps } from '@/Components/Admin/Users/ClientUsersPanel';
import UserManagementTabs from '@/Components/Admin/Users/UserManagementTabs';


interface User {
  id: number;
  name: string;
  email: string;
  employee_id?: string;
  roles: { id: number; name: string }[];
  role: string;
  status?: string;
  avatar_url?: string;
  initials?: string;
  zone?: { id: number; name: string } | null;
  created_at: string;
  updated_at: string;
  phone?: string;
  zone_id?: number | null;
  client_id?: number | null;
  client_role?: 'primary' | 'contact' | 'viewer' | null;
}

interface Filters {
  search?: string;
  per_page?: number | string;
  role?: string;
  status?: string;
  zone_id?: number | string;
  sort?: string;
  direction?: string;
}

interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

interface StaffUsersIndexProps {
  mode: 'staff';
  isSuperAdmin: boolean;
  users: {
    data: User[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number | null;
    to?: number | null;
    links?: PaginationLink[];
  };
  filters: Filters;
  roles: Role[];
  zones: Zone[];
  clients: Client[];
}

type UsersIndexProps =
  | StaffUsersIndexProps
  | (ClientUsersPanelProps & { mode: 'clients'; isSuperAdmin: true });

export default function UsersIndex(props: UsersIndexProps) {
  if (props.mode === 'clients') {
    return <ClientUsersPanel users={props.users} filters={props.filters} clients={props.clients} availableClients={props.availableClients} />;
  }

  return <StaffUsersIndex {...props} />;
}

function StaffUsersIndex({ users, filters, roles, zones, clients, isSuperAdmin }: StaffUsersIndexProps) {
  const [search, setSearch] = useState(filters.search || '');
  const [roleFilter, setRoleFilter] = useState(filters.role || '!client');
  const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const initialPerPage = Number(filters?.per_page ?? users.per_page ?? 20);
  const [perPage, setPerPage] = useState<number>(initialPerPage);
  const { push } = useNotification();

  // Create User modal state
  const [showCreate, setShowCreate] = useState(false);
  const {
    data: createData,
    setData: setCreateData,
    post: postCreate,
    transform: transformCreate,
    processing: creating,
    errors: createErrors,
    reset: resetCreate,
  } = useForm<CreateUserForm>({
    name: '',
    email: '',
    phone: '',
    employee_id: '',
    role: roles?.[0]?.name || 'admin',
    zone_id: null,
    status: 'active',
    client_id: null,
    client_role: 'contact',
  });

  const openCreate = () => {
    resetCreate();
    setCreateData('role', roles?.[0]?.name || 'admin');
    setCreateData('status', 'active');
    setCreateData('zone_id', null);
    setCreateData('employee_id', '');
    setCreateData('client_id', null);
    setCreateData('client_role', 'contact');
    setShowCreate(true);
  };

  const roleNormalized = (createData.role || '').toLowerCase().replace(' ', '_');
  const zoneRequired = roleNormalized === 'zone_commander';
  const clientRequired = roleNormalized === 'client';
  const zoneValid = !zoneRequired || !!createData.zone_id;
  const clientValid = !clientRequired || !!createData.client_id;
  const canCreate = !!createData.name && !!createData.email && !!(createData.role && createData.role.length) && zoneValid && clientValid && !creating;

  useEffect(() => {
    if (roleNormalized !== 'zone_commander' && createData.zone_id !== null) {
      setCreateData('zone_id', null);
    } else if (roleNormalized === 'zone_commander' && (createData.zone_id === null || createData.zone_id === '')) {
      if (zones && zones.length > 0) {
        setCreateData('zone_id', zones[0].id);
      }
    }
    
    // Reset client fields when role is not client
    if (roleNormalized !== 'client') {
      setCreateData('client_id', null);
      setCreateData('client_role', 'contact');
    } else if (roleNormalized === 'client' && !createData.client_id && clients.length > 0) {
      setCreateData('client_id', clients[0].id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createData.role]);

  const submitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate) return;
    transformCreate((data) => ({
      ...data,
      zone_id: data.zone_id === '' ? null : data.zone_id,
      client_id: data.client_id === '' ? null : data.client_id,
      role: (data.role || '').trim(),
    }));
    postCreate(safeRoute('admin.users.store'), {
      preserveScroll: true,
      onSuccess: () => {
        setShowCreate(false);
        resetCreate();
        push('User created');
      },
      onError: () => push('Failed to create user'),
    });
  };

  // Edit User modal state
  const [showEdit, setShowEdit] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState<EditUserForm | null>(null);
  const [updating, setUpdating] = useState(false);

  function showToast(message: string) {
    push(message, 'info');
  }

  const handleSearch = () => {
    router.get(
      safeRoute('admin.users.index'),
      {
        search: search.trim() || undefined,
        per_page: perPage,
        role: roleFilter || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const handleRoleFilterChange = (role: string) => {
    setRoleFilter(role);
    router.get(
      safeRoute('admin.users.index'),
      {
        search: search.trim() || undefined,
        per_page: perPage,
        role: role || undefined,
        status: statusFilter === 'all' ? undefined : statusFilter,
        page: 1,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const handleStatusFilterChange = (status: string) => {
    setStatusFilter(status);
    router.get(
      safeRoute('admin.users.index'),
      {
        search: search.trim() || undefined,
        per_page: perPage,
        role: roleFilter || undefined,
        status: status === 'all' ? undefined : status,
        page: 1,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      employee_id: user.employee_id || '',
      role: user.roles[0]?.name || '',
      status: user.status || 'active',
      zone_id: user.zone_id ?? null,
      client_id: user.client_id ?? null,
      client_role: user.client_role ?? 'contact',
    });
    setShowEdit(true);
  };

  const submitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editForm) return;
    setUpdating(true);
    router.put(
      safeRoute('admin.users.update', { user: editingUser.id }),
      {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone,
        employee_id: editForm.employee_id,
        role: editForm.role,
        status: editForm.status,
        zone_id: editForm.zone_id === '' ? null : editForm.zone_id,
        client_id: editForm.client_id === '' ? null : editForm.client_id,
        client_role: editForm.client_role,
      },
      {
        preserveScroll: true,
        onFinish: () => setUpdating(false),
        onSuccess: () => setShowEdit(false),
      }
    );
  };

  const handleCreateClose = () => { if (!creating) setShowCreate(false); };
  const handleEditClose = () => { if (!updating) setShowEdit(false); };

  return (
    <AuthenticatedLayout header="User Management">
      <Head title="Users" />
      <PageContainer>
        <PageHeader
          title="User Management"
          description="Manage staff accounts, roles, and system access."
          actions={
            <Button onClick={openCreate}>
              <IconMapper name="Plus" size={16} className="mr-2" />
              Add user
            </Button>
          }
        />
        <UserManagementTabs current="staff" isSuperAdmin={isSuperAdmin} />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Staff accounts"
            value={users.total ?? users.data.length}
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
            icon={<IconMapper name="Shield" size={20} />}
            title="Roles"
            value={roles.length}
            subtitle="Available roles"
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="MapPin" size={20} />}
            title="Zones"
            value={zones.length}
            subtitle="Available zones"
            color="amber"
          />
        </StatGrid>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="SlidersHorizontal" size={20} className="text-coin-500" />
              Find staff accounts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="min-w-0 flex-1">
                <label htmlFor="staff-user-search" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Search users
                </label>
                <div className="relative">
                  <IconMapper name="Search" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input
                    id="staff-user-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && handleSearch()}
                    placeholder="Name, email, employee ID or phone"
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="w-full sm:w-auto">
                <label htmlFor="staff-user-role" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Role
                </label>
                <select
                  id="staff-user-role"
                  value={roleFilter}
                  onChange={(event) => handleRoleFilterChange(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm shadow-black/5 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none sm:min-w-48"
                >
                  <option value="!client">All staff roles</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.name}>
                      {role.name.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-auto">
                <label htmlFor="staff-user-status" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Status
                </label>
                <select
                  id="staff-user-status"
                  value={statusFilter}
                  onChange={(event) => handleStatusFilterChange(event.target.value)}
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 shadow-sm shadow-black/5 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100 dark:shadow-none sm:min-w-36"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Button type="button" onClick={handleSearch}>
                  <IconMapper name="Search" size={16} className="mr-2" />
                  Search
                </Button>
                {(search || statusFilter !== 'all' || roleFilter !== '!client') && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setRoleFilter('!client');
                      setStatusFilter('all');
                      router.get(safeRoute('admin.users.index'), { per_page: perPage }, { preserveState: true, preserveScroll: true });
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
                <IconMapper name="Users" size={20} className="text-coin-500" />
                Staff directory
              </CardTitle>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                {users.from ?? 0}–{users.to ?? 0} of {users.total ?? users.data.length} accounts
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
                      search: search.trim() || undefined,
                      per_page: nextPerPage,
                      role: roleFilter || undefined,
                      status: statusFilter === 'all' ? undefined : statusFilter,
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
          <CardContent className="space-y-3 p-4 sm:p-5">
            {users.data.length === 0 ? (
              <EmptyState
                title={search || statusFilter !== 'all' || roleFilter !== '!client' ? 'No users match these filters' : 'No staff accounts yet'}
                description={search || statusFilter !== 'all' || roleFilter !== '!client' ? 'Try broadening your search or clearing the filters.' : 'Create a staff account to give someone access to the system.'}
                icon={<IconMapper name="Users" size={28} />}
                action={
                  search || statusFilter !== 'all' || roleFilter !== '!client' ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setSearch('');
                        setRoleFilter('!client');
                        setStatusFilter('all');
                        router.get(safeRoute('admin.users.index'), { per_page: perPage }, { preserveState: true, preserveScroll: true });
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : (
                    <Button type="button" onClick={openCreate}>
                      <IconMapper name="Plus" size={16} className="mr-2" />
                      Add staff user
                    </Button>
                  )
                }
              />
            ) : (
              users.data.map((user) => (
                <div
                  key={user.id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-coin-300 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-coin-700"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-coin-700 text-sm font-bold text-white dark:bg-coin-600">
                        {user.initials || user.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-gray-900 dark:text-gray-100">{user.name}</h3>
                          <Badge variant={user.status === 'active' ? 'success' : 'secondary'}>
                            {user.status || 'Active'}
                          </Badge>
                          <Badge className="border border-coin-200 bg-coin-100 text-coin-900 dark:border-coin-700 dark:bg-coin-900/30 dark:text-coin-100">
                            {user.roles[0]?.name?.replaceAll('_', ' ') || 'No role'}
                          </Badge>
                        </div>
                        <div className="mt-1 flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <IconMapper name="Mail" size={14} className="shrink-0 text-gray-400" />
                            <span className="truncate">{user.email}</span>
                          </span>
                          {user.employee_id && (
                            <span className="flex items-center gap-1.5">
                              <IconMapper name="IdCard" size={14} className="shrink-0 text-gray-400" />
                              {user.employee_id}
                            </span>
                          )}
                          {user.phone && (
                            <span className="flex items-center gap-1.5">
                              <IconMapper name="Phone" size={14} className="shrink-0 text-gray-400" />
                              {user.phone}
                            </span>
                          )}
                          {user.zone && (
                            <span className="flex items-center gap-1.5">
                              <IconMapper name="MapPin" size={14} className="shrink-0 text-gray-400" />
                              {user.zone.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 sm:ml-4 sm:justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`View ${user.name}`}
                        title="View user"
                        onClick={() => {
                          setViewingUser(user);
                          setShowDetails(true);
                        }}
                      >
                        <IconMapper name="Eye" size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${user.name}`}
                        title="Edit user"
                        onClick={() => openEdit(user)}
                      >
                        <IconMapper name="Pencil" size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`${user.status === 'active' ? 'Deactivate' : 'Activate'} ${user.name}`}
                        title={user.status === 'active' ? 'Deactivate user' : 'Activate user'}
                        disabled={loadingId === user.id}
                        className={user.status === 'active' ? 'text-amber-600 hover:text-amber-700' : 'text-emerald-600 hover:text-emerald-700'}
                        onClick={async () => {
                          const newStatus = user.status === 'active' ? 'inactive' : 'active';
                          if (!await showConfirm(`Set ${user.name}'s status to ${newStatus}?`)) return;
                          setLoadingId(user.id);
                          router.put(
                            safeRoute('admin.users.update', { user: user.id }),
                            { status: newStatus },
                            {
                              preserveScroll: true,
                              onSuccess: () => showToast(`${user.name} set to ${newStatus}`),
                              onError: () => showToast(`Failed to update ${user.name}'s status`),
                              onFinish: () => setLoadingId(null),
                            },
                          );
                        }}
                      >
                        <IconMapper name={user.status === 'active' ? 'PauseCircle' : 'PlayCircle'} size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${user.name}`}
                        title="Delete user"
                        className="text-red-600 hover:text-red-700"
                        onClick={async () => {
                          if (await showConfirm(`Delete ${user.name}? This action cannot be undone.`)) {
                            router.delete(safeRoute('admin.users.destroy', { user: user.id }), { preserveScroll: true });
                          }
                        }}
                      >
                        <IconMapper name="Trash2" size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
          <Pagination
            currentPage={users.current_page ?? 1}
            lastPage={users.last_page ?? 1}
            total={users.total}
            perPage={users.per_page ?? perPage}
            from={users.from ?? 0}
            to={users.to ?? 0}
            baseUrl={safeRoute('admin.users.index')}
            filters={{
              search: search.trim() || undefined,
              per_page: perPage,
              role: roleFilter || undefined,
              status: statusFilter === 'all' ? undefined : statusFilter,
              zone_id: filters.zone_id || undefined,
              sort: filters.sort || 'name',
              direction: filters.direction || 'asc',
            }}
          />
        </Card>
      <CreateUserModal
        show={showCreate}
        onClose={handleCreateClose}
        onSubmit={submitCreate}
        roles={roles}
        zones={zones}
        clients={clients}
        data={createData}
        setData={setCreateData}
        errors={createErrors}
        canCreate={canCreate}
        processing={creating}
        zoneValid={zoneValid}
        clientValid={clientValid}
      />
      <EditUserModal
        show={showEdit}
        onClose={handleEditClose}
        onSubmit={submitEdit}
        roles={roles}
        zones={zones}
        clients={clients}
        data={editForm}
        setData={(data) => setEditForm(data)}
        processing={updating}
      />
      <UserDetailsModal
        open={showDetails}
        onClose={() => setShowDetails(false)}
        user={viewingUser}
        onEdit={() => {
          setShowDetails(false);
          if (viewingUser) openEdit(viewingUser);
        }}
      />
</PageContainer>
    </AuthenticatedLayout>
);
}
