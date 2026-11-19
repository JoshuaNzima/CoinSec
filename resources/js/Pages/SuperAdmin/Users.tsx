import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import useNotification from '@/Providers/useNotifications';
import UserDetailsModal from '@/Components/Users/UserDetailsModal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import UserCreateDialog from './Users/UserCreateDialog';
import UserDirectory from './Users/UserDirectory';
import UserEditDialog from './Users/UserEditDialog';
import type { Role, UserFormValues, UserRow, UsersData, Zone } from './Users/types';

interface UsersIndexProps {
  users: UsersData;
  filters: { search?: string };
  roles: Role[];
  zones: Zone[];
}

export default function SuperAdminUsers({ users, filters, roles, zones }: UsersIndexProps) {
  const [search, setSearch] = React.useState(filters.search || '');
  const [showAdd, setShowAdd] = React.useState(false);
  const [showEdit, setShowEdit] = React.useState(false);
  const [showDetails, setShowDetails] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<UserRow | null>(null);
  const [saving, setSaving] = React.useState(false);
  const { push } = useNotification();

  // Helper to get user initials
  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Loading states for individual row actions
  const [loading, setLoading] = React.useState<Record<string, boolean>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  const setLoadingState = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const setErrorState = (key: string, value: string) => {
    setErrors((prev) => ({ ...prev, [key]: value }));
    if (value) {
      setTimeout(() => setErrors((prev) => ({ ...prev, [key]: '' })), 5000);
    }
  };

  const handleDelete = async (user: UserRow) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    setLoadingState(`delete_${user.id}`, true);
    setErrorState(`delete_${user.id}`, '');
    router.delete(safeRoute('admin.users.destroy', { user: user.id }), {
      preserveScroll: true,
      onFinish: () => setLoadingState(`delete_${user.id}`, false),
      onSuccess: () => push(`User ${user.name} deleted`, 'success'),
      onError: (errs: any) => {
        const msg = (Object.values(errs)[0] as string) || 'Failed to delete user';
        setErrorState(`delete_${user.id}`, msg);
        push(msg, 'error');
      },
    });
  };

  const handleToggleStatus = async (user: UserRow) => {
    const newStatus = user.status === 'active' ? 'inactive' : 'active';
    if (!confirm(`Set status to ${newStatus}?`)) return;
    setLoadingState(`toggle_${user.id}`, true);
    setErrorState(`toggle_${user.id}`, '');
    try {
      await router.put(
        safeRoute('admin.users.update', { user: user.id }),
        { status: newStatus },
        {
          preserveScroll: true,
        },
      );
      push(`User ${user.name} set to ${newStatus}`, 'success');
    } catch (e) {
      setErrorState(`toggle_${user.id}`, 'Failed to update status');
      push('Failed to update user status', 'error');
    } finally {
      setLoadingState(`toggle_${user.id}`, false);
    }
  };

  const [createForm, setCreateForm] = React.useState<UserFormValues>({
    name: '',
    email: '',
    phone: '',
    employee_id: '',
    role: roles?.[0]?.name || 'admin',
    status: 'active',
    zone_id: '',
  });

  const [editForm, setEditForm] = React.useState<UserFormValues>({
    name: '',
    email: '',
    phone: '',
    employee_id: '',
    role: '',
    status: 'active',
    zone_id: '',
  });

  React.useEffect(() => {
    if (selectedUser) {
      setEditForm({
        name: selectedUser.name || '',
        email: selectedUser.email || '',
        phone: selectedUser.phone || '',
        employee_id: selectedUser.employee_id || '',
        role: selectedUser.roles?.[0]?.name || '',
        status: selectedUser.status || 'active',
        zone_id: selectedUser.zone_id ?? '',
      });
    }
  }, [selectedUser]);

  const roleNormalized = (createForm.role || '').toLowerCase().replace(' ', '_');
  const createZoneRequired = roleNormalized === 'zone_commander';
  const createZoneValid = !createZoneRequired || !!createForm.zone_id;
  const canCreate = !!createForm.name && !!createForm.email && !!createForm.role && createZoneValid && !saving;

  React.useEffect(() => {
    if (roleNormalized !== 'zone_commander' && createForm.zone_id !== null) {
      setCreateForm((prev) => ({ ...prev, zone_id: '' }));
    } else if (roleNormalized === 'zone_commander' && (createForm.zone_id === null || createForm.zone_id === '')) {
      if (zones && zones.length > 0) {
        setCreateForm((prev) => ({ ...prev, zone_id: zones[0].id }));
      }
    }
  }, [createForm.role, roleNormalized, zones]);

  const editRoleNormalized = (editForm.role || '').toLowerCase().replace(' ', '_');
  const editZoneRequired = editRoleNormalized === 'zone_commander';
  const editZoneValid = !editZoneRequired || !!editForm.zone_id;
  const canEdit = !!editForm.name && !!editForm.email && !!editForm.role && editZoneValid && !saving;

  React.useEffect(() => {
    if (editRoleNormalized !== 'zone_commander' && editForm.zone_id !== null && editForm.zone_id !== '') {
      setEditForm((prev) => ({ ...prev, zone_id: '' }));
    } else if (editRoleNormalized === 'zone_commander' && (editForm.zone_id === null || editForm.zone_id === '')) {
      if (zones && zones.length > 0) {
        setEditForm((prev) => ({ ...prev, zone_id: zones[0].id }));
      }
    }
  }, [editForm.role, editRoleNormalized, zones]);

  const handleSearch = () => {
    router.get(safeRoute('superadmin.users'), { search }, { preserveState: true });
  };

  const submitCreate = () => {
    setSaving(true);
    const payload: any = {
      ...createForm,
      role: (createForm.role || '').trim(),
      zone_id: createForm.zone_id ? createForm.zone_id : null,
    };
    router.post(safeRoute('admin.users.store'), payload, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowAdd(false);
        push('User created');
        setCreateForm({
          name: '',
          email: '',
          phone: '',
          employee_id: '',
          role: roles?.[0]?.name || 'admin',
          status: 'active',
          zone_id: '',
        });
      },
      onError: () => push('Failed to create user'),
    });
  };

  const submitUpdate = () => {
    if (!selectedUser) return;
    setSaving(true);
    const payload: any = { ...editForm, role: (editForm.role || '').trim() };
    if (!payload.password) {
      delete payload.password;
      delete payload.password_confirmation;
    }
    if (!payload.zone_id) payload.zone_id = null;
    router.put(safeRoute('admin.users.update', { user: selectedUser.id }), payload, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowEdit(false);
        push('User updated');
      },
      onError: () => push('Failed to update user'),
    });
  };

  return (
    <AuthenticatedLayout header="Users Management">
      <Head title="Users" />
      <PageContainer>
        <PageHeader title={'Users Management'} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Hero Header */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 text-white shadow-2xl">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
            <div className="relative p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <IconMapper name="Users" size={32} />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold">Users Management</h1>
                  <p className="text-red-100 mt-1">Create, edit and manage system users and their roles</p>
                </div>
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
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {users.total ?? users.data.length}
                  </p>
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
                    {users.data.filter((u: UserRow) => u.status === 'active').length}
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

          {/* Search and Add */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">User Directory</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Manage system users and their access</p>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md transition-all transform hover:scale-105"
            >
              <IconMapper name="Plus" size={20} />
              Add User
            </button>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 min-w-0 relative">
                <span className="absolute left-3 top-3 text-gray-400">
                  <IconMapper name="Search" size={20} />
                </span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search by name or email..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-red-500"
                />
              </div>
              <button
                onClick={handleSearch}
                className="w-full sm:w-auto px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium"
              >
                Search
              </button>
            </div>
          </div>

          <UserDirectory
            users={users}
            loading={loading}
            errors={errors}
            getInitials={getInitials}
            onView={(user) => {
              setSelectedUser(user);
              setShowDetails(true);
            }}
            onEdit={(user) => {
              setSelectedUser(user);
              setShowEdit(true);
            }}
            onDelete={handleDelete}
            onToggleStatus={handleToggleStatus}
            onNavigate={(url) =>
              router.get(url, { search: search || undefined }, { preserveScroll: true, preserveState: true })
            }
          />

          <UserCreateDialog
            open={showAdd}
            form={createForm}
            roles={roles}
            zones={zones}
            saving={saving}
            canSubmit={canCreate}
            onChange={(updates) => setCreateForm((form) => ({ ...form, ...updates }))}
            onClose={() => setShowAdd(false)}
            onSubmit={submitCreate}
          />
          <UserEditDialog
            open={showEdit}
            user={selectedUser}
            form={editForm}
            roles={roles}
            zones={zones}
            saving={saving}
            canSubmit={canEdit}
            onChange={(updates) => setEditForm((form) => ({ ...form, ...updates }))}
            onClose={() => setShowEdit(false)}
            onSubmit={submitUpdate}
          />

          {/* User Details Modal */}
          <UserDetailsModal
            open={showDetails}
            onClose={() => setShowDetails(false)}
            user={selectedUser}
            onEdit={() => {
              setShowDetails(false);
              setShowEdit(true);
            }}
          />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
