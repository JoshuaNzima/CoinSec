import IconMapper from '@/Components/IconMapper';

export interface Guard {
  id: number;
  name: string;
  employee_id: string;
  phone?: string;
  status?: string;
  supervisor?: { id: number; name: string } | null;
}

interface PaginationLink {
  url: string | null;
  active: boolean;
  label: string;
}

interface DriverTableProps {
  guards: Guard[];
  currentPage: number | string | null | undefined;
  lastPage: number | string | null | undefined;
  links?: PaginationLink[];
  selectedGuardIds: number[];
  loadingId: number | null;
  onTogglePageSelection: () => void;
  onToggleGuardSelection: (id: number) => void;
  onShowDetails: (id: number) => void;
  onEdit: (id: number) => void;
  onAssignSite: (guard: Guard) => void;
  onAssignSupervisor: (id: number) => void;
  onDelete: (guard: Guard) => void;
  onToggleStatus: (guard: Guard) => void;
  onDismiss: (guard: Guard) => void;
  onAbscond: (guard: Guard) => void;
  onNavigate: (url: string) => void;
}

export default function DriverTable({
  guards,
  currentPage,
  lastPage,
  links,
  selectedGuardIds,
  loadingId,
  onTogglePageSelection,
  onToggleGuardSelection,
  onShowDetails,
  onEdit,
  onAssignSite,
  onAssignSupervisor,
  onDelete,
  onToggleStatus,
  onDismiss,
  onAbscond,
  onNavigate,
}: DriverTableProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-900/50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              <input
                type="checkbox"
                className="rounded border-gray-300"
                checked={guards.length > 0 && guards.every((guard) => selectedGuardIds.includes(guard.id))}
                onChange={onTogglePageSelection}
              />
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Driver
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Employee ID
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Supervisor
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Phone
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {guards.map((guard) => (
            <tr key={guard.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <td className="px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  className="rounded border-gray-300"
                  checked={selectedGuardIds.includes(guard.id)}
                  onChange={() => onToggleGuardSelection(guard.id)}
                />
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center text-white font-bold">
                    {guard.name.charAt(0)}
                  </div>
                  <button onClick={() => onShowDetails(guard.id)} className="text-left">
                    <div className="font-medium text-gray-900 dark:text-gray-100 hover:underline">{guard.name}</div>
                  </button>
                </div>
              </td>
              <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{guard.employee_id}</td>
              <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                {guard.supervisor?.name || 'Unassigned'}
              </td>
              <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">{guard.phone || 'N/A'}</td>
              <td className="px-6 py-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    guard.status === 'active'
                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100'
                      : guard.status === 'suspended'
                        ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
                        : guard.status === 'absconded'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-100'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100'
                  }`}
                >
                  {guard.status || 'Active'}
                </span>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onEdit(guard.id)}
                    className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition"
                    title="Edit"
                    aria-label="Edit"
                  >
                    <IconMapper name="Pencil" size={18} />
                  </button>
                  <button
                    onClick={() => onAssignSite(guard)}
                    className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition"
                    title="Assign to site"
                    aria-label="Assign to site"
                  >
                    <IconMapper name="MapPin" size={18} />
                  </button>
                  <button
                    onClick={() => onAssignSupervisor(guard.id)}
                    className="p-2 bg-gray-800 hover:bg-gray-900 text-white rounded-lg transition"
                    title="Assign Supervisor"
                    aria-label="Assign Supervisor"
                  >
                    <IconMapper name="UserPlus" size={18} />
                  </button>
                  <button
                    onClick={() => onDelete(guard)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition"
                    title="Delete"
                    aria-label="Delete"
                  >
                    <IconMapper name="Trash" size={18} />
                  </button>
                  <button
                    onClick={() => onToggleStatus(guard)}
                    className="p-2 text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition"
                    title={guard.status === 'active' ? 'Suspend driver' : 'Reinstate driver'}
                    aria-label={guard.status === 'active' ? 'Suspend driver' : 'Reinstate driver'}
                    disabled={loadingId === guard.id}
                  >
                    {loadingId === guard.id ? (
                      <IconMapper name="Loader2" size={18} />
                    ) : (
                      <IconMapper name={guard.status === 'active' ? 'PauseCircle' : 'PlayCircle'} size={18} />
                    )}
                  </button>
                  <button
                    onClick={() => onDismiss(guard)}
                    className="p-2 text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800 rounded-lg transition"
                    title="Dismiss driver"
                    aria-label="Dismiss driver"
                    disabled={loadingId === guard.id}
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={() => onAbscond(guard)}
                    className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition"
                    title="Mark as absconded"
                    aria-label="Mark as absconded"
                    disabled={loadingId === guard.id}
                  >
                    Abscond
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {guards.length === 0 && (
            <tr>
              <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                No drivers found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="p-4 border-t dark:border-gray-700 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="text-sm text-gray-600 dark:text-gray-300">
          Page {currentPage ?? ''} of {lastPage ?? ''}
        </div>
        {selectedGuardIds.length > 0 && (
          <div className="text-xs text-gray-500 dark:text-gray-400">{selectedGuardIds.length} selected</div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {Array.isArray(links) &&
            links
              .filter((link) => link.url !== null)
              .map((link, index) => (
                <button
                  key={index}
                  className={`px-3 py-1 rounded border dark:border-gray-700 ${link.active ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200'}`}
                  onClick={() => onNavigate(link.url!)}
                  dangerouslySetInnerHTML={{ __html: link.label }}
                />
              ))}
        </div>
      </div>
    </div>
  );
}
