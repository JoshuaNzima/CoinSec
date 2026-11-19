import { FormEvent } from 'react';
import Modal from '@/Components/Modal';
import { Client, EditUserForm, Role, SetFormData, Zone } from './types';

const fieldClassName =
  'mt-1 w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950';

interface Props {
  show: boolean;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
  roles: Role[];
  zones: Zone[];
  clients: Client[];
  data: EditUserForm | null;
  setData: (data: EditUserForm) => void;
  processing: boolean;
}

export default function EditUserModal({
  show,
  onClose,
  onSubmit,
  roles,
  zones,
  clients,
  data,
  setData,
  processing,
}: Props) {
  const roleNormalized = (data?.role || '').toLowerCase().replace(' ', '_');
  const isZoneCommander = roleNormalized === 'zone_commander';
  const isClient = roleNormalized === 'client';
  const update = <K extends keyof EditUserForm>(key: K, value: EditUserForm[K]) => {
    if (data) setData({ ...data, [key]: value });
  };

  return (
    <Modal show={show} onClose={onClose} maxWidth="2xl">
      <div className="p-4 sm:p-6 bg-white dark:bg-gray-800">
        <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Edit User</h2>
        {!data ? (
          <div className="text-sm text-gray-500 dark:text-gray-400">Loading...</div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
                <input className={fieldClassName} value={data.name} onChange={(event) => update('name', event.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                <input className={fieldClassName} value={data.email} onChange={(event) => update('email', event.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                <input className={fieldClassName} value={data.phone || ''} onChange={(event) => update('phone', event.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Employee ID</label>
                <input className={fieldClassName} value={data.employee_id || ''} onChange={(event) => update('employee_id', event.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Role</label>
                <select className={fieldClassName} value={data.role} onChange={(event) => update('role', event.target.value)}>
                  <option value="">-- Select Role --</option>
                  {roles.map((role) => <option key={role.id} value={role.name}>{role.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                <select className={fieldClassName} value={data.status} onChange={(event) => update('status', event.target.value)}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              {isZoneCommander && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Assigned Zone</label>
                  <select
                    className={fieldClassName}
                    value={data.zone_id === null ? '' : String(data.zone_id)}
                    onChange={(event) => update('zone_id', event.target.value ? Number(event.target.value) : null)}
                  >
                    <option value="">-- Unassigned --</option>
                    {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
                  </select>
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
                      onChange={(event) => update('client_id', event.target.value ? Number(event.target.value) : null)}
                    >
                      <option value="">Select a client...</option>
                      {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client Role</label>
                    <select
                      className={fieldClassName}
                      value={data.client_role || 'contact'}
                      onChange={(event) =>
                        update('client_role', event.target.value as NonNullable<EditUserForm['client_role']>)
                      }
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
                className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="px-4 py-2 rounded-md bg-coin-700 text-white hover:bg-coin-600 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 disabled:opacity-60"
              >
                {processing ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
