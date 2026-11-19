import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import type { Role, UserFormValues, Zone } from './types';

interface UserCreateDialogProps {
  open: boolean;
  form: UserFormValues;
  roles: Role[];
  zones: Zone[];
  saving: boolean;
  canSubmit: boolean;
  onChange: (updates: Partial<UserFormValues>) => void;
  onClose: () => void;
  onSubmit: () => void;
}

export default function UserCreateDialog({
  open,
  form,
  roles,
  zones,
  saving,
  canSubmit,
  onChange,
  onClose,
  onSubmit,
}: UserCreateDialogProps) {
  return (
    <Modal show={open} onClose={onClose} maxWidth="2xl">
      <div className="p-4 sm:p-6 bg-white dark:bg-gray-900">
        <div className="flex items-center gap-2 mb-4">
          <IconMapper name="UserPlus" size={20} className="text-coin-600" />
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add User</h2>
        </div>
        <div className="mb-4 p-3 bg-coin-50 dark:bg-coin-950/30 border border-coin-200 dark:border-coin-800 rounded-lg">
          <p className="text-sm text-coin-800 dark:text-coin-200">
            <IconMapper name="Info" size={14} className="inline mr-1" />
            User ID will be auto-generated. A password reset email will be sent to the user.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name *</label>
            <input
              value={form.name}
              onChange={(event) => onChange({ name: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => onChange({ email: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phone</label>
            <input
              value={form.phone}
              onChange={(event) => onChange({ phone: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Employee ID <span className="text-gray-400">(Auto-generated)</span>
            </label>
            <input
              value={form.employee_id}
              onChange={(event) => onChange({ employee_id: event.target.value })}
              placeholder="Leave empty to auto-generate"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Role *</label>
            <select
              value={form.role}
              onChange={(event) => onChange({ role: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            >
              <option value="">-- Select Role --</option>
              {roles.map((role) => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Assigned Zone</label>
            <select
              value={form.zone_id}
              onChange={(event) => onChange({ zone_id: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            >
              <option value="">-- Unassigned --</option>
              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
            <select
              value={form.status}
              onChange={(event) => onChange({ status: event.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg dark:bg-gray-900 dark:text-gray-100"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-lg font-bold"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!canSubmit}
            className={`px-6 py-3 rounded-lg font-bold text-white ${canSubmit ? 'bg-coin-700 hover:bg-coin-600' : 'bg-gray-400 cursor-not-allowed'}`}
          >
            {saving ? 'Saving...' : 'Save User'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
