import IconMapper from '@/Components/IconMapper';
import type { UserRow, UsersData } from './types';

interface UserDirectoryProps {
  users: UsersData;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  getInitials: (name: string) => string;
  onView: (user: UserRow) => void;
  onEdit: (user: UserRow) => void;
  onDelete: (user: UserRow) => void;
  onToggleStatus: (user: UserRow) => void;
  onNavigate: (url: string) => void;
}

function UserPagination({
  users,
  onNavigate,
}: Pick<UserDirectoryProps, 'users' | 'onNavigate'>) {
  const links = users.links ?? [];
  const previousLink = links.find((link) => link.label.includes('Previous') || link.label.includes('«'));
  const nextLink = links.find((link) => link.label.includes('Next') || link.label.includes('»'));

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-2 sm:p-4">
      <div className="flex sm:hidden justify-between items-center gap-2">
        <button
          onClick={() => previousLink?.url && onNavigate(previousLink.url)}
          disabled={!previousLink}
          className="touch-target-min px-3 py-2 text-xs font-medium rounded border dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 disabled:opacity-50"
        >
          <IconMapper name="ChevronLeft" size={14} className="mr-1" />
          Prev
        </button>
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
          {users.current_page || 1} / {users.last_page || 1}
        </span>
        <button
          onClick={() => nextLink?.url && onNavigate(nextLink.url)}
          disabled={!nextLink}
          className="touch-target-min px-3 py-2 text-xs font-medium rounded border dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 disabled:opacity-50"
        >
          Next
          <IconMapper name="ChevronRight" size={14} className="ml-1" />
        </button>
      </div>

      <div className="hidden sm:flex sm:flex-row items-center justify-between gap-3">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Showing {users.from || 1} to {users.to || users.data.length} of {users.total || users.data.length} results
        </div>
        <div className="flex flex-wrap items-center gap-1 justify-end">
          {links
            .filter((link) => link.url)
            .map((link, index) => (
              <button
                key={index}
                className={`px-3 py-1.5 text-sm rounded border dark:border-gray-700 transition-colors touch-target-min ${
                  link.active
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
                onClick={() => link.url && onNavigate(link.url)}
                dangerouslySetInnerHTML={{ __html: link.label }}
              />
            ))}
        </div>
      </div>
    </div>
  );
}

export default function UserDirectory({
  users,
  loading,
  errors,
  getInitials,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
  onNavigate,
}: UserDirectoryProps) {
  return (
    <>
      <div className="grid gap-3 md:hidden">
        {users.data.map((user) => (
          <div
            key={user.id}
            className="rounded-xl bg-white dark:bg-gray-900 shadow-md border border-gray-100 dark:border-gray-800 p-4 space-y-3"
          >
            <div className="flex items-center gap-3">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-red-200 dark:border-red-800"
                />
              ) : (
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                  {user.initials || getInitials(user.name)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <button onClick={() => onView(user)} className="text-left hover:underline">
                  <div className="font-semibold text-gray-900 dark:text-gray-100 truncate">{user.name}</div>
                </button>
                <div className="text-sm text-gray-500 dark:text-gray-400 truncate">{user.email}</div>
              </div>
              <span className="px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 rounded-full text-xs font-semibold">
                {user.roles?.[0]?.name || 'No Role'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-500 dark:text-gray-400">Employee: {user.employee_id || 'N/A'}</div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  user.status === 'active'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                }`}
              >
                {user.status || 'Active'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onView(user)}
                className="flex-1 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition flex items-center justify-center gap-1"
                title="View Details"
              >
                <IconMapper name="Eye" size={16} />
                <span className="hidden sm:inline">View</span>
              </button>
              <button
                type="button"
                onClick={() => onEdit(user)}
                className="flex-1 px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition flex items-center justify-center gap-1"
                title="Edit"
              >
                <IconMapper name="Pencil" size={16} />
                <span className="hidden sm:inline">Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(user)}
                disabled={loading[`delete_${user.id}`]}
                className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Delete"
              >
                {loading[`delete_${user.id}`] ? '...' : <IconMapper name="Trash" size={18} />}
              </button>
              <button
                type="button"
                onClick={() => onToggleStatus(user)}
                disabled={loading[`toggle_${user.id}`]}
                className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                title={user.status === 'active' ? 'Deactivate user' : 'Activate user'}
              >
                {loading[`toggle_${user.id}`] ? (
                  '...'
                ) : (
                  <IconMapper name={user.status === 'active' ? 'PauseCircle' : 'PlayCircle'} size={18} />
                )}
              </button>
            </div>
            {(errors[`delete_${user.id}`] || errors[`toggle_${user.id}`]) && (
              <div className="text-xs text-red-600 dark:text-red-400">
                {errors[`delete_${user.id}`] || errors[`toggle_${user.id}`]}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="hidden md:block bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900/50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                Email
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {users.data.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-red-200 dark:border-red-800"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {user.initials || getInitials(user.name)}
                      </div>
                    )}
                    <div>
                      <button onClick={() => onView(user)} className="text-left hover:underline">
                        <div className="font-medium text-gray-900 dark:text-gray-100">{user.name}</div>
                      </button>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{user.employee_id || 'N/A'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{user.email}</td>
                <td className="px-6 py-4">
                  <span className="px-3 py-1 bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 rounded-full text-xs font-semibold">
                    {user.roles?.[0]?.name || 'No Role'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      user.status === 'active'
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {user.status || 'Active'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onView(user)}
                      className="p-2 text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg transition"
                      title="View Details"
                    >
                      <IconMapper name="Eye" size={18} />
                    </button>
                    <button
                      onClick={() => onEdit(user)}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                      title="Edit"
                    >
                      <IconMapper name="Pencil" size={18} />
                    </button>
                    <button
                      onClick={() => onDelete(user)}
                      disabled={loading[`delete_${user.id}`]}
                      className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading[`delete_${user.id}`] ? '...' : <IconMapper name="Trash" size={18} />}
                    </button>
                    <button
                      onClick={() => onToggleStatus(user)}
                      disabled={loading[`toggle_${user.id}`]}
                      className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                      title={user.status === 'active' ? 'Deactivate user' : 'Activate user'}
                    >
                      <IconMapper name={user.status === 'active' ? 'ToggleLeft' : 'ToggleRight'} size={18} />
                    </button>
                    {(errors[`delete_${user.id}`] || errors[`toggle_${user.id}`]) && (
                      <span className="text-xs text-red-600 dark:text-red-400 ml-2">
                        {errors[`delete_${user.id}`] || errors[`toggle_${user.id}`]}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {users.links && users.data.length > 0 && <UserPagination users={users} onNavigate={onNavigate} />}
    </>
  );
}
