import React, { useEffect, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout'
import IconMapper from '@/Components/IconMapper';
import useNotification from '@/Providers/useNotifications';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Pagination } from '@/Components/ui/Pagination';
import { safeRoute } from '@/utils/route';
import CreateUserModal from '@/Components/Admin/Users/CreateUserModal';
import EditUserModal from '@/Components/Admin/Users/EditUserModal';
import {
  Client,
  CreateUserForm,
  EditUserForm,
  Role,
  Zone,
} from '@/Components/Admin/Users/types';

interface User {
  id: number;
  name: string;
  email: string;
  employee_id?: string;
  roles: { id: number; name: string }[];
  role: string;
  status?: string;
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

interface UsersIndexProps {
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

export default function UsersIndex({ users, filters, roles, zones, clients }: UsersIndexProps) {
  const [search, setSearch] = useState(filters.search || '');
  const [roleFilter, setRoleFilter] = useState(filters.role || '!client');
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
  const [editForm, setEditForm] = useState<EditUserForm | null>(null);
  const [updating, setUpdating] = useState(false);

  function showToast(message: string) {
    push(message, 'info');
  }

  const handleSearch = () => {
    router.get(safeRoute('admin.users.index'), { search, per_page: perPage, role: roleFilter || '' }, { preserveState: true });
  };

  const handleRoleFilterChange = (role: string) => {
    setRoleFilter(role);
    router.get(safeRoute('admin.users.index'), { search, per_page: perPage, role }, { preserveState: true });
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
    <AuthenticatedLayout header="Users Management">
      <Head title="Users" />
      <PageContainer>
        <PageHeader title={"Users Management"} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-coin-700 via-coin-600 to-coin-500 text-white shadow-2xl">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
          <div className="relative p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <IconMapper name="Users" size={32} />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold">Users Management</h1>
                  <p className="text-coin-100 mt-1">Manage system users and permissions</p>
                </div>
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-white text-coin-700 hover:bg-coin-50 rounded-lg font-bold shadow-lg transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-coin-600"
              >
                <IconMapper name="Plus" size={20} />
                Add User
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg text-blue-600">
                <IconMapper name="Users" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{users.total ?? users.data.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Total Users</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg text-green-600">
                <IconMapper name="UserCheck" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {users.data.filter((u: User) => u.status === 'active').length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Active</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg text-purple-600">
                <IconMapper name="Shield" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{roles.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Roles</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-lg text-amber-600">
                <IconMapper name="MapPin" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{zones.length}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Zones</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm shadow-black/5 dark:shadow-none p-6">
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 relative">
              <span className="absolute left-3 top-3 text-gray-400"><IconMapper name="Search" size={20} /></span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search by name or email..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
              />
            </div>
            <button
              onClick={handleSearch}
              className="w-full sm:w-auto px-6 py-2 bg-coin-700 hover:bg-coin-600 text-white rounded-lg font-medium focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
            >
              Search
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm text-gray-600 dark:text-gray-400">Per Page:</label>
            <select
              value={String(perPage)}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPerPage(v);
                router.get(safeRoute('admin.users.index'), { search, per_page: v, page: 1, role: roleFilter }, { preserveState: true });
              }}
              className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>

            <span className="text-sm text-gray-400">|</span>

            <label className="text-sm text-gray-600 dark:text-gray-400">Role:</label>
            <select
              value={roleFilter}
              onChange={(e) => handleRoleFilterChange(e.target.value)}
              className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-coin-500"
            >
              <option value="!client">Employees (excl. clients)</option>
              <option value="client">Client Users Only</option>
              {roles.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name.replace('_', ' ')}
                </option>
              ))}
            </select>

            <span className="text-sm text-gray-500 dark:text-gray-400">
              Showing {users.from ?? 0} to {users.to ?? 0} of {users.total ?? users.data.length}
            </span>
          </div>
        </div>

        {/* Users List - Card Based */}
        {users.data.length === 0 ? (
          <EmptyState
            title="No users found"
            description={search ? "Try adjusting your search." : "Add your first user to get started."}
          />
        ) : (
          <div className="space-y-3">
            {users.data.map((user) => (
              <Card
                key={user.id}
                className="overflow-hidden hover:shadow-lg transition-shadow"
              >
                <div className="flex flex-col sm:flex-row">
                  {/* Left accent bar based on status */}
                  <div className={`w-full sm:w-1.5 ${
                    user.status === 'active' ? 'bg-emerald-500' : 'bg-gray-500'
                  }`} />

                  <div className="flex-1 p-4 sm:p-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          {/* Avatar */}
                          <div className="w-12 h-12 bg-gradient-to-br from-coin-600 to-coin-700 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                              {user.name}
                            </h3>
                            <span className="text-sm text-gray-500 dark:text-gray-400">
                              {user.email}
                            </span>
                          </div>
                          <Badge className={`text-xs ${
                            user.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-700/40 dark:text-gray-300 dark:border-gray-600'
                          }`}>
                            <IconMapper name={user.status === 'active' ? 'CheckCircle' : 'XCircle'} size={12} className="mr-1 inline" />
                            {user.status || 'Active'}
                          </Badge>
                          <Badge className="bg-coin-100 text-coin-800 dark:bg-coin-500/10 dark:text-coin-200 text-xs">
                            {user.roles[0]?.name?.replace('_', ' ') || 'No Role'}
                          </Badge>
                        </div>

                        {/* Info Row */}
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-gray-400">
                          <span className="flex items-center gap-1">
                            <IconMapper name="IDCard" size={14} />
                            {user.employee_id || 'N/A'}
                          </span>
                          {user.phone && (
                            <span className="flex items-center gap-1">
                              <IconMapper name="Phone" size={14} />
                              {user.phone}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right side: Actions */}
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(user)}
                          title="Edit user"
                        >
                          <IconMapper name="Pencil" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const newStatus = user.status === 'active' ? 'inactive' : 'active';
                            if (!confirm(`Are you sure you want to set status to ${newStatus}?`)) return;
                            setLoadingId(user.id);
                            try {
                              await router.put(safeRoute('admin.users.update', { user: user.id }), { status: newStatus });
                              showToast(`User ${user.name} set to ${newStatus}`);
                            } catch (e) {
                              showToast('Failed to update user status');
                            } finally {
                              setLoadingId(null);
                            }
                          }}
                          disabled={loadingId === user.id}
                          title={user.status === 'active' ? 'Deactivate user' : 'Activate user'}
                          className={user.status === 'active' ? 'text-amber-600' : 'text-emerald-600'}
                        >
                          <IconMapper name={user.status === 'active' ? 'PauseCircle' : 'PlayCircle'} size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this user?')) {
                              router.delete(safeRoute('admin.users.destroy', { user: user.id }));
                            }
                          }}
                          title="Delete user"
                          className="text-red-500"
                        >
                          <IconMapper name="Trash" size={16} />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Pagination
          currentPage={users.current_page ?? 1}
          lastPage={users.last_page ?? 1}
          total={users.total}
          perPage={users.per_page ?? perPage}
          from={users.from ?? 0}
          to={users.to ?? 0}
          baseUrl={safeRoute('admin.users.index')}
          filters={{
            search,
            per_page: perPage,
            role: roleFilter,
            status: filters.status ?? '',
            zone_id: filters.zone_id ?? '',
            sort: filters.sort ?? 'name',
            direction: filters.direction ?? 'asc',
          }}
        />
      </div>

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
</PageContainer>
    </AuthenticatedLayout>
);
}
