import React, { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { router, useForm, Head } from '@inertiajs/react';
import { Plus, UserPlus, Shield, Search } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import RolesDirectory from '@/Pages/SuperAdmin/Roles/RolesDirectory';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import { safeRoute } from '@/utils/route';

const ConfirmModal = lazy(() => import('@/Components/ConfirmModal'));

interface User {
  id: number;
  name: string;
  email: string;
}
interface Permission {
  id: number;
  name: string;
}
interface Role {
  id: number;
  name: string;
  permissions: Permission[];
  users: User[];
}

interface RolesResponse {
  data: Role[];
  current_page: number;
  last_page: number;
  from: number;
  to: number;
  total: number;
  prev_page_url: string | null;
  next_page_url: string | null;
}

interface Props {
  roles: RolesResponse;
  permissions: { data: Permission[] };
  users: { data: User[]; total?: number };
  flash?: { success?: string; error?: string };
}

export default function Roles({ roles, permissions, users, flash = {} }: Props) {
  const roleForm = useForm({ name: '' });
  const permissionForm = useForm({ name: '' });
  const [search, setSearch] = useState('');
  const [searchUser, setSearchUser] = useState('');

  const [assigning, setAssigning] = useState<Record<number, boolean>>({});
  const [removing, setRemoving] = useState<Record<number, boolean>>({});
  const [toggling, setToggling] = useState<Record<number, boolean>>({});

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {});
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');

  const roleNameRef = useRef<HTMLInputElement | null>(null);
  const permissionNameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    roleNameRef.current?.focus();
  }, []);

  const openConfirm = (title: string, message: string, action: () => void) => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmAction(() => action);
    setConfirmOpen(true);
  };

  const createRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.data.name.trim()) return roleForm.setError('name', 'Please enter a role name');
    roleForm.post(safeRoute('superadmin.roles.store'), {
      preserveState: false,
      onSuccess: () => {
        roleForm.reset('name');
        roleNameRef.current?.focus();
      },
    });
  };

  const deleteRole = useCallback((roleId: number, roleName: string) => {
    router.delete(safeRoute('superadmin.roles.delete', { role: roleId }));
  }, []);

  const createPermission = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissionForm.data.name.trim()) return permissionForm.setError('name', 'Please enter a permission name');
    permissionForm.post(safeRoute('superadmin.permissions.store'), {
      onSuccess: () => {
        permissionForm.reset('name');
        permissionNameRef.current?.focus();
        router.reload({ only: ['roles', 'permissions', 'users', 'flash'] });
      },
    });
  };

  const togglePermission = useCallback((roleId: number, permName: string) => {
    setToggling((prev) => ({ ...prev, [roleId]: true }));
    router.post(
      safeRoute('superadmin.roles.togglePermission', { role: roleId }),
      { permission: permName },
      {
        preserveScroll: true,
        onFinish: () =>
          setToggling((prev) => {
            const copy = { ...prev };
            delete copy[roleId];
            return copy;
          }),
      },
    );
  }, []);

  const assignUser = useCallback((roleId: number, userId: number) => {
    if (!userId) return;
    setAssigning((prev) => ({ ...prev, [roleId]: true }));
    router.post(
      safeRoute('superadmin.roles.assignUser', { role: roleId }),
      { user_id: userId },
      {
        preserveScroll: true,
        onFinish: () =>
          setAssigning((prev) => {
            const copy = { ...prev };
            delete copy[roleId];
            return copy;
          }),
      },
    );
  }, []);

  const removeUser = useCallback((roleId: number, userId: number) => {
    setRemoving((prev) => ({ ...prev, [roleId]: true }));
    router.post(
      safeRoute('superadmin.roles.removeUser', { role: roleId }),
      { user_id: userId },
      {
        preserveScroll: true,
        onFinish: () =>
          setRemoving((prev) => {
            const copy = { ...prev };
            delete copy[roleId];
            return copy;
          }),
      },
    );
  }, []);

  const changePage = useCallback((pageUrl: string | null) => {
    if (!pageUrl) return;
    router.get(pageUrl);
  }, []);

  const searchRoles = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      router.get(
        safeRoute('superadmin.roles.index'),
        { q: search, q_user: searchUser },
        { only: ['roles', 'permissions', 'users', 'flash'], preserveState: true, preserveScroll: true },
      );
    },
    [search, searchUser],
  );

  const userOptions = useMemo(() => users?.data ?? [], [users]);

  return (
    <AuthenticatedLayout header="Roles & Permissions">
      <Head title="Roles & Permissions" />
      <PageContainer>
        <SuperAdminPageHeader
          title="Roles & Permissions"
          description="Define role capabilities and manage access across the platform."
          iconName="ShieldCheck"
          eyebrow="IDENTITY & ACCESS"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Hero Header */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 text-white shadow-2xl">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
            <div className="relative p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                  <IconMapper name="ShieldCheck" size={32} />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold">Access model</h1>
                  <p className="text-red-100 mt-1">Current role and permission administration.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg text-blue-600">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{roles?.total ?? 0}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Roles</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg text-purple-600">
                  <IconMapper name="Key" size={20} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {permissions?.data?.length ?? 0}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Permissions</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg text-green-600">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {users.total ?? users.data.length}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Total Users</p>
                </div>
              </div>
            </div>
          </div>

          {flash?.success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start">
              <div className="flex-shrink-0 h-5 w-5 text-green-400">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium">{flash.success}</p>
              </div>
            </div>
          )}

          {flash?.error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start">
              <div className="flex-shrink-0 h-5 w-5 text-red-400">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium">{flash.error}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-6 lg:col-span-1">
              <div className="bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
                <div className="px-6 py-4 bg-gradient-to-r from-coin-50 to-coin-100 dark:from-coin-900/30 dark:to-coin-900/10 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Create Role</h2>
                    <Shield className="h-5 w-5 text-coin-600 dark:text-coin-400" />
                  </div>
                </div>
                <div className="p-6">
                  <form onSubmit={createRole} className="space-y-4">
                    <div>
                      <label
                        htmlFor="roleName"
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      >
                        Role Name <span className="text-red-500 ml-0.5">*</span>
                      </label>
                      <input
                        ref={roleNameRef}
                        id="roleName"
                        type="text"
                        value={roleForm.data.name}
                        onChange={(e) => roleForm.setData('name', e.target.value)}
                        className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-coin-500 focus:ring-coin-500 dark:bg-gray-700/50 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 sm:text-sm transition duration-150 ease-in-out"
                        placeholder="e.g. finance_officer"
                        required
                      />
                      {roleForm.errors.name && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{roleForm.errors.name}</p>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={roleForm.processing}
                        className="inline-flex items-center justify-center rounded-lg border border-transparent bg-coin-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-coin-700 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                      >
                        {roleForm.processing ? (
                          <>
                            <svg
                              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              ></path>
                            </svg>
                            Creating...
                          </>
                        ) : (
                          <>
                            <Plus className="-ml-1 mr-2 h-4 w-4" />
                            Create Role
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
                <div className="px-6 py-4 bg-gradient-to-r from-coin-50 to-coin-100 dark:from-coin-900/30 dark:to-coin-900/10 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Create Permission</h2>
                    <Shield className="h-5 w-5 text-coin-600 dark:text-coin-400" />
                  </div>
                </div>
                <div className="p-6">
                  <form onSubmit={createPermission} className="space-y-4">
                    <div>
                      <label
                        htmlFor="permissionName"
                        className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
                      >
                        Permission Name <span className="text-red-500 ml-0.5">*</span>
                      </label>
                      <input
                        ref={permissionNameRef}
                        id="permissionName"
                        type="text"
                        value={permissionForm.data.name}
                        onChange={(e) => permissionForm.setData('name', e.target.value)}
                        className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-coin-500 focus:ring-coin-500 dark:bg-gray-700/50 dark:border-gray-600 dark:text-white dark:placeholder-gray-400 sm:text-sm transition duration-150 ease-in-out"
                        placeholder="e.g. finance.view"
                        required
                      />
                      {permissionForm.errors.name && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{permissionForm.errors.name}</p>
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={permissionForm.processing}
                        className="inline-flex items-center justify-center rounded-lg border border-transparent bg-coin-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-coin-700 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                      >
                        {permissionForm.processing ? (
                          <>
                            <svg
                              className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              ></path>
                            </svg>
                            Creating...
                          </>
                        ) : (
                          <>
                            <Plus className="-ml-1 mr-2 h-4 w-4" />
                            Create Permission
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900/80 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Roles List</h2>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Manage user roles and their permissions
                      </p>
                    </div>
                    <form onSubmit={searchRoles} className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                      <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Search className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-coin-500 focus:border-coin-500 dark:bg-gray-700/50 dark:text-white dark:placeholder-gray-400 sm:text-sm transition duration-150 ease-in-out"
                          placeholder="Search roles/permissions..."
                        />
                      </div>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Search className="h-4 w-4 text-gray-400" />
                        </div>
                        <input
                          type="text"
                          value={searchUser}
                          onChange={(e) => setSearchUser(e.target.value)}
                          className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-coin-500 focus:border-coin-500 dark:bg-gray-700/50 dark:text-white dark:placeholder-gray-400 sm:text-sm transition duration-150 ease-in-out"
                          placeholder="Search users..."
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-coin-600 hover:bg-coin-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-coin-500 transition-colors duration-200"
                      >
                        <Search className="h-4 w-4 mr-2" />
                        Search
                      </button>
                    </form>
                  </div>
                </div>
                <div className="p-6">
                  <RolesDirectory
                    roles={roles}
                    permissions={permissions}
                    users={userOptions}
                    toggling={toggling}
                    assigning={assigning}
                    removing={removing}
                    onTogglePermission={togglePermission}
                    onAssignUser={assignUser}
                    onRemoveUser={removeUser}
                    onDeleteRole={deleteRole}
                    openConfirm={openConfirm}
                    changePage={changePage}
                  />
                </div>
              </div>
            </div>
          </div>

          <Suspense fallback={null}>
            <ConfirmModal
              open={confirmOpen}
              title={confirmTitle}
              message={confirmMessage}
              onConfirm={() => {
                setConfirmOpen(false);
                confirmAction();
              }}
              onCancel={() => setConfirmOpen(false)}
            />
          </Suspense>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
