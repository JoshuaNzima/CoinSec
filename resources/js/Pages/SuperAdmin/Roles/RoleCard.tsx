import React, { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { ChevronDown, ChevronUp, Pencil, Save, Trash2, UserPlus, X } from 'lucide-react';
import { safeRoute } from '@/utils/route';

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

interface RoleCardProps {
  role: Role;
  permissions: Permission[];
  users: User[];
  toggling: Record<number, boolean>;
  assigning: Record<number, boolean>;
  removing: Record<number, boolean>;
  onTogglePermission: (roleId: number, permission: string) => void;
  onAssignUser: (roleId: number, userId: number) => void;
  onRemoveUser: (roleId: number, userId: number) => void;
  onDelete: (roleId: number, roleName: string) => void;
  openConfirm: (title: string, message: string, action: () => void) => void;
}

const RoleCard = React.memo(function RoleCard({
  role,
  permissions,
  users,
  toggling,
  assigning,
  removing,
  onTogglePermission,
  onAssignUser,
  onRemoveUser,
  onDelete,
  openConfirm,
}: RoleCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [showAllPerms, setShowAllPerms] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const nameForm = useForm({ name: role.name });
  const PERM_SHOW_LIMIT = 6;

  // Use global permissions list for toggling; reflect active state from role.permissions
  const allPermissions = permissions ?? [];
  const displayedPermissions = showAllPerms ? allPermissions : allPermissions.slice(0, PERM_SHOW_LIMIT);
  const isCoreRole = ['admin', 'super_admin'].includes(role.name);

  const saveRoleName = (event: React.FormEvent) => {
    event.preventDefault();
    if (!nameForm.data.name.trim()) {
      nameForm.setError('name', 'Please enter a role name');
      return;
    }

    nameForm.put(safeRoute('superadmin.roles.update', { role: role.id }), {
      preserveScroll: true,
      onSuccess: () => {
        nameForm.setData('name', nameForm.data.name.trim());
        setEditingName(false);
      },
    });
  };

  return (
    <article
      aria-labelledby={`role-${role.id}-title`}
      className="bg-gray-50 dark:bg-gray-700/30 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 transition-all duration-150 hover:shadow-md"
    >
      <header className="px-6 py-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  aria-expanded={expanded}
                  aria-controls={`role-${role.id}-panel`}
                  onClick={() => setExpanded((prev) => !prev)}
                  className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800/60 focus:outline-none focus:ring-2 focus:ring-coin-500"
                >
                  {expanded ? (
                    <ChevronUp className="h-5 w-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-gray-500" />
                  )}
                </button>
                <div>
                  <h3 id={`role-${role.id}-title`} className="text-lg font-semibold text-gray-900 dark:text-white">
                    {role.name}
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-sm text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200">
                      {role.permissions?.length ?? 0} Permissions
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {role.users?.length ?? 0} Users
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {editingName ? (
              <form onSubmit={saveRoleName} className="flex items-center gap-2">
                <div>
                  <input
                    autoFocus
                    aria-label={`New name for ${role.name}`}
                    value={nameForm.data.name}
                    onChange={(event) => nameForm.setData('name', event.target.value)}
                    maxLength={100}
                    className="w-48 rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  {nameForm.errors.name && (
                    <p className="mt-1 text-xs text-red-600">{nameForm.errors.name}</p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={nameForm.processing}
                  aria-label={`Save name for ${role.name}`}
                  className="inline-flex items-center rounded-md bg-coin-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-coin-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    nameForm.reset();
                    nameForm.clearErrors();
                    setEditingName(false);
                  }}
                  disabled={nameForm.processing}
                  aria-label={`Cancel renaming ${role.name}`}
                  className="inline-flex items-center rounded-md border border-gray-300 px-2.5 py-1.5 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>
            ) : (
              !isCoreRole && (
                <button
                  type="button"
                  onClick={() => {
                    nameForm.setData('name', role.name);
                    nameForm.clearErrors();
                    setEditingName(true);
                  }}
                  aria-label={`Rename role ${role.name}`}
                  className="inline-flex items-center rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                >
                  <Pencil className="mr-1 h-4 w-4" /> Rename
                </button>
              )
            )}
            <button
              aria-label={`Delete role ${role.name}`}
              onClick={() =>
                openConfirm(
                  'Delete Role',
                  `Are you sure you want to delete the role "${role.name}"? This action cannot be undone.`,
                  () => onDelete(role.id, role.name),
                )
              }
              className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </button>
          </div>
        </div>
      </header>

      {expanded && (
        <div className="p-6" id={`role-${role.id}-panel`}>
          <section aria-label="permissions" className="mb-4">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Permissions</h4>
            <div className="flex flex-wrap gap-2">
              {displayedPermissions.map((permission: Permission) => {
                const isActive = role.permissions?.some((p: Permission) => p.name === permission.name);
                return (
                  <button
                    key={permission.id}
                    type="button"
                    onClick={() => onTogglePermission(role.id, permission.name)}
                    role="switch"
                    aria-checked={isActive}
                    aria-label={`${isActive ? 'Revoke' : 'Grant'} ${permission.name} for ${role.name}`}
                    disabled={!!toggling[role.id]}
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${isActive ? 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'} ${!!toggling[role.id] ? 'opacity-70 cursor-wait' : ''}`}
                  >
                    {permission.name}
                    {isActive && (
                      <span className="ml-1.5 inline-flex items-center justify-center h-4 w-4 rounded-full bg-coin-700 text-white text-[10px]">
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}

              {allPermissions.length > PERM_SHOW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllPerms((prev) => !prev)}
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  {showAllPerms ? 'Show less' : `+${allPermissions.length - PERM_SHOW_LIMIT} more`}
                </button>
              )}
              {allPermissions.length === 0 && (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  No permissions defined yet. Create one on the left.
                </div>
              )}
            </div>
          </section>

          <section aria-label="assigned-users">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-2">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">Assigned Users</h4>
              <div className="relative w-full sm:w-64">
                <select
                  onChange={(e) => {
                    const userId = Number((e.target as HTMLSelectElement).value);
                    if (userId) {
                      onAssignUser(role.id, userId);
                      (e.target as HTMLSelectElement).value = '';
                    }
                  }}
                  disabled={!!assigning[role.id]}
                  aria-label={`Assign user to ${role.name}`}
                  className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-coin-500 focus:border-coin-500 dark:bg-gray-700 dark:text-white sm:text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                  defaultValue=""
                >
                  <option value="">Select a user to add...</option>
                  {users
                    ?.filter((u: User) => !role.users?.some((ru: User) => ru.id === u.id))
                    .map((u: User) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — {u.email}
                      </option>
                    ))}
                </select>
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <UserPlus className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>

            {role.users?.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {role.users.map((user: User) => (
                  <div
                    key={user.id}
                    className="inline-flex items-center bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full pl-3 pr-2 py-1 text-sm font-medium text-gray-700 dark:text-gray-200"
                  >
                    <span className="truncate">{user.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm(
                          'Remove User',
                          `Are you sure you want to remove ${user.name} from the ${role.name} role?`,
                          () => onRemoveUser(role.id, user.id),
                        )
                      }
                      disabled={!!removing[role.id]}
                      aria-label={`Remove ${user.name} from ${role.name}`}
                      aria-busy={!!removing[role.id]}
                      className="ml-1.5 inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-gray-400 hover:text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {removing[role.id] ? (
                        <svg
                          className="animate-spin h-3.5 w-3.5 text-gray-500"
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
                      ) : (
                        <X className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-sm text-gray-500 dark:text-gray-400">
                No users assigned to this role yet.
              </div>
            )}
          </section>
        </div>
      )}
    </article>
  );
});

export default RoleCard;
