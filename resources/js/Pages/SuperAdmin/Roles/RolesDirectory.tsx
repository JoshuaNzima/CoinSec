import { ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import RoleCard from '@/Pages/SuperAdmin/Roles/RoleCard';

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

interface RolesDirectoryProps {
  roles: RolesResponse;
  permissions: { data: Permission[] };
  users: User[];
  toggling: Record<number, boolean>;
  assigning: Record<number, boolean>;
  removing: Record<number, boolean>;
  onTogglePermission: (roleId: number, permission: string) => void;
  onAssignUser: (roleId: number, userId: number) => void;
  onRemoveUser: (roleId: number, userId: number) => void;
  onDeleteRole: (roleId: number, roleName: string) => void;
  openConfirm: (title: string, message: string, action: () => void) => void;
  changePage: (pageUrl: string | null) => void;
}

export default function RolesDirectory({
  roles,
  permissions,
  users,
  toggling,
  assigning,
  removing,
  onTogglePermission,
  onAssignUser,
  onRemoveUser,
  onDeleteRole,
  openConfirm,
  changePage,
}: RolesDirectoryProps) {
  return (
    <>
      <div className="space-y-4">
        {roles.data.length > 0 ? (
          roles.data.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              permissions={permissions}
              users={users}
              toggling={toggling}
              assigning={assigning}
              removing={removing}
              onTogglePermission={onTogglePermission}
              onAssignUser={onAssignUser}
              onRemoveUser={onRemoveUser}
              onDelete={onDeleteRole}
              openConfirm={openConfirm}
            />
          ))
        ) : (
          <div className="text-center py-8">
            <Shield className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No roles found</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Get started by creating a new role.</p>
          </div>
        )}
      </div>

      {roles.data.length > 0 && (
        <div className="mt-6 flex items-center justify-between border-t border-gray-200 dark:border-gray-700 pt-4">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => changePage(roles.prev_page_url)}
              disabled={!roles.prev_page_url}
              className="relative inline-flex items-center rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => changePage(roles.next_page_url)}
              disabled={!roles.next_page_url}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>

          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Showing <span className="font-medium">{roles.from ?? 0}</span> to{' '}
                <span className="font-medium">{roles.to ?? 0}</span> of{' '}
                <span className="font-medium">{roles.total ?? 0}</span> results
              </p>
            </div>
            <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
              <button
                onClick={() => changePage(roles.prev_page_url)}
                disabled={!roles.prev_page_url}
                className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="sr-only">Previous</span>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-900 dark:text-white ring-1 ring-inset ring-gray-300 dark:ring-gray-600">
                Page {roles.current_page ?? 1} of {roles.last_page ?? 1}
              </span>
              <button
                onClick={() => changePage(roles.next_page_url)}
                disabled={!roles.next_page_url}
                className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 dark:ring-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="sr-only">Next</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
