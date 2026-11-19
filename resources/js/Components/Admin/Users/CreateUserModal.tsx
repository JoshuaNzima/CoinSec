import { FormEvent } from 'react';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import {
  Client,
  CreateUserForm,
  Role,
  SetFormData,
  Zone,
} from './types';

const fieldClassName =
  'mt-1 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950';

interface Props {
  show: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
  roles: Role[];
  zones: Zone[];
  clients: Client[];
  data: CreateUserForm;
  setData: SetFormData<CreateUserForm>;
  errors: Partial<Record<keyof CreateUserForm, string>>;
  canCreate: boolean;
  processing: boolean;
  zoneValid: boolean;
  clientValid: boolean;
}

export default function CreateUserModal({
  show,
  onClose,
  onSubmit,
  roles,
  zones,
  clients,
  data,
  setData,
  errors,
  canCreate,
  processing,
  zoneValid,
  clientValid,
}: Props) {
  const roleNormalized = (data.role || '').toLowerCase().replace(' ', '_');
  const isZoneCommander = roleNormalized === 'zone_commander';
  const isClient = roleNormalized === 'client';

  return (
    <Modal show={show} onClose={onClose} maxWidth="2xl">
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
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
              <input
                className={fieldClassName}
                value={data.name}
                onChange={(event) => setData('name', event.target.value)}
                required
              />
              {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Employee ID <span className="text-gray-400">(Auto-generated if empty)</span>
              </label>
              <input
                className={fieldClassName}
                value={data.employee_id || ''}
                onChange={(event) => setData('employee_id', event.target.value)}
                placeholder="Leave empty to auto-generate"
              />
              {errors.employee_id && <p className="text-xs text-red-600 mt-1">{errors.employee_id}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input
                type="email"
                className={fieldClassName}
                value={data.email}
                onChange={(event) => setData('email', event.target.value)}
                required
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
              <input
                className={fieldClassName}
                value={data.phone || ''}
                onChange={(event) => setData('phone', event.target.value)}
              />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role</label>
              <select
                className={fieldClassName}
                value={data.role || ''}
                onChange={(event) => setData('role', event.target.value)}
              >
                {roles.map((role) => (
                  <option key={role.id} value={role.name}>{role.name.replace('_', ' ')}</option>
                ))}
              </select>
              {errors.role && <p className="text-xs text-red-600 mt-1">{errors.role}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
              <select
                className={fieldClassName}
                value={data.status}
                onChange={(event) => setData('status', event.target.value as CreateUserForm['status'])}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              {errors.status && <p className="text-xs text-red-600 mt-1">{errors.status}</p>}
            </div>
            {isZoneCommander && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Assigned Zone</label>
                <select
                  className={fieldClassName}
                  value={data.zone_id === null ? '' : String(data.zone_id)}
                  onChange={(event) => setData('zone_id', event.target.value ? Number(event.target.value) : null)}
                >
                  <option value="">No Zone Assigned</option>
                  {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
                </select>
                {errors.zone_id && <p className="text-xs text-red-600 mt-1">{errors.zone_id}</p>}
                {!zoneValid && <p className="text-xs text-red-600 mt-1">Zone is required for Zone Commander.</p>}
              </div>
            )}
            {isClient && (
              <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Linked Client <span className="text-red-500">*</span>
                  </label>
                  <select
                    className={fieldClassName}
                    value={data.client_id === null ? '' : String(data.client_id)}
                    onChange={(event) => setData('client_id', event.target.value ? Number(event.target.value) : null)}
                  >
                    <option value="">Select a client...</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                  </select>
                  {errors.client_id && <p className="text-xs text-red-600 mt-1">{errors.client_id}</p>}
                  {!clientValid && <p className="text-xs text-red-600 mt-1">Client is required for client users.</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client Role</label>
                  <select
                    className={fieldClassName}
                    value={data.client_role || 'contact'}
                    onChange={(event) => setData('client_role', event.target.value as NonNullable<CreateUserForm['client_role']>)}
                  >
                    <option value="primary">Primary Contact</option>
                    <option value="contact">Contact</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Primary: Full access | Contact: Standard access | Viewer: Read-only
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canCreate}
              className={`px-4 py-2 rounded-md text-white ${canCreate ? 'bg-coin-700 hover:bg-coin-600' : 'bg-gray-400 cursor-not-allowed'}`}
            >
              {processing ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
