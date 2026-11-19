import React from 'react';
import Modal from '@/Components/Modal';
import DriverForm from '@/Components/Guards/DriverForm';
import AssignSiteModal from '@/Components/Guards/AssignSiteModal';
import ConfirmModal from '@/Components/ConfirmModal';
import ReasonModal from '@/Components/ReasonModal';
import { assetUrl } from '@/utils/assetUrl';

interface Supervisor {
  id: number;
  name: string;
}

interface Zone {
  id: number;
  name: string;
}

interface DriverManagementDialogsProps {
  showAdd: boolean;
  showEdit: boolean;
  showDetails: boolean;
  showAssign: boolean;
  showSupervisor: boolean;
  selectedGuard: any | null;
  supervisors: Supervisor[];
  zones: Zone[];
  saving: boolean;
  photoCreate: File | null;
  photoEdit: File | null;
  selectedSupervisorId: string;
  actionLoading: Record<string, boolean>;
  confirmOpen: boolean;
  confirmTitle: string;
  confirmMessage: string;
  reasonOpen: boolean;
  reasonTitle: string;
  reasonMessage: string;
  onCloseAdd: () => void;
  onCloseEdit: () => void;
  onCloseDetails: () => void;
  onCloseAssign: () => void;
  onCloseSupervisor: () => void;
  onPhotoCreateChange: (photo: File | null) => void;
  onPhotoEditChange: (photo: File | null) => void;
  onSubmitCreate: (form: any) => void;
  onSubmitUpdate: (form: any) => void;
  onSupervisorChange: (id: string) => void;
  onSubmitSupervisor: (event: React.FormEvent<HTMLFormElement>) => void;
  onUnassignSupervisor: () => void;
  onAssignSiteSuccess: () => void;
  onConfirm: () => void;
  onCancelConfirm: () => void;
  onSubmitReason: (reason: string) => void;
  onCancelReason: () => void;
}

export default function DriverManagementDialogs({
  showAdd,
  showEdit,
  showDetails,
  showAssign,
  showSupervisor,
  selectedGuard,
  supervisors,
  zones,
  saving,
  photoCreate,
  photoEdit,
  selectedSupervisorId,
  actionLoading,
  confirmOpen,
  confirmTitle,
  confirmMessage,
  reasonOpen,
  reasonTitle,
  reasonMessage,
  onCloseAdd,
  onCloseEdit,
  onCloseDetails,
  onCloseAssign,
  onCloseSupervisor,
  onPhotoCreateChange,
  onPhotoEditChange,
  onSubmitCreate,
  onSubmitUpdate,
  onSupervisorChange,
  onSubmitSupervisor,
  onUnassignSupervisor,
  onAssignSiteSuccess,
  onConfirm,
  onCancelConfirm,
  onSubmitReason,
  onCancelReason,
}: DriverManagementDialogsProps) {
  return (
    <>
      <Modal show={showAdd} onClose={onCloseAdd} maxWidth="2xl">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-800">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Add Driver</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => onPhotoCreateChange(event.target.files?.[0] || null)}
              className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 dark:file:bg-gray-800 dark:file:text-gray-100"
            />
          </div>
          <DriverForm
            initialData={{ status: 'active', employee_role: 'driver' }}
            supervisors={supervisors}
            onSubmit={onSubmitCreate}
            canAssignSupervisor={true}
            processing={saving}
            errors={{}}
            hideCancel={false}
            onCancel={onCloseAdd}
          />
        </div>
      </Modal>

      <Modal show={showEdit} onClose={onCloseEdit} maxWidth="2xl">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-800">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Edit Driver</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Photo</label>
            <input
              type="file"
              accept="image/*"
              onChange={(event) => onPhotoEditChange(event.target.files?.[0] || null)}
              className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 dark:file:bg-gray-800 dark:file:text-gray-100"
            />
          </div>
          {selectedGuard && (
            <DriverForm
              initialData={{ ...selectedGuard, employee_role: 'driver' }}
              supervisors={supervisors}
              onSubmit={onSubmitUpdate}
              canAssignSupervisor={true}
              processing={saving}
              errors={{}}
              hideCancel={false}
              onCancel={onCloseEdit}
            />
          )}
        </div>
      </Modal>

      <Modal show={showDetails} onClose={onCloseDetails} maxWidth="xl">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Driver Details</h2>
          </div>
          {!selectedGuard ? (
            <div className="text-sm text-gray-500">Loading...</div>
          ) : (
            <div className="space-y-4">
              {(() => {
                const photo = selectedGuard.photo as string | undefined;
                if (!photo) return null;
                const url = photo.startsWith('http')
                  ? photo
                  : assetUrl(`storage/${photo.replace(/^\/?storage\/?/, '')}`);
                return (
                  <div className="flex items-center gap-3">
                    <img
                      src={url}
                      alt={selectedGuard.name}
                      className="w-24 h-24 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                    />
                    <div className="text-sm text-gray-600 dark:text-gray-300">Profile photo</div>
                  </div>
                );
              })()}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="text-sm text-gray-500">Name</span>
                  <div className="font-medium">{selectedGuard.name}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Employee ID</span>
                  <div className="font-medium">{selectedGuard.employee_id}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Phone</span>
                  <div className="font-medium">{selectedGuard.phone || '—'}</div>
                </div>
                <div>
                  <span className="text-sm text-gray-500">Email</span>
                  <div className="font-medium">{selectedGuard.email || '—'}</div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Identity</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">Date of Birth</span>
                    <div>{selectedGuard.date_of_birth || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Gender</span>
                    <div>{selectedGuard.gender || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">ID Number</span>
                    <div>{selectedGuard.id_number || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Role</span>
                    <div>{selectedGuard.employee_role || 'driver'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Guard Type</span>
                    <div>{selectedGuard.guard_type || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">Supervisor</span>
                    <div>{selectedGuard.supervisor?.name || '—'}</div>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Residence</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500">Address</span>
                    <div>{selectedGuard.residence_address || selectedGuard.address || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">City</span>
                    <div>{selectedGuard.residence_city || '—'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500">District</span>
                    <div>{selectedGuard.residence_district || '—'}</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <AssignSiteModal
        open={showAssign}
        onClose={onCloseAssign}
        guardId={selectedGuard?.id ?? null}
        zones={zones}
        scope="admin"
        onSuccess={onAssignSiteSuccess}
      />

      <Modal show={showSupervisor} onClose={onCloseSupervisor} maxWidth="md">
        <form onSubmit={onSubmitSupervisor} className="p-4 sm:p-6 space-y-4 bg-white dark:bg-gray-800">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Assign Supervisor</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Supervisor</label>
            <select
              value={selectedSupervisorId}
              onChange={(event) => onSupervisorChange(event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
            >
              <option value="">Select...</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onCloseSupervisor}
              className="px-4 py-2 rounded-md border dark:border-slate-600 bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={actionLoading.unassignSupervisor}
              onClick={onUnassignSupervisor}
              className="px-4 py-2 rounded-md bg-yellow-600 hover:bg-yellow-700 text-white disabled:opacity-50"
            >
              {actionLoading.unassignSupervisor ? 'Unassigning...' : 'Unassign'}
            </button>
            <button
              type="submit"
              disabled={!selectedSupervisorId || actionLoading.assignSupervisor}
              className="px-4 py-2 rounded-md bg-red-700 hover:bg-red-800 text-white disabled:opacity-50"
            >
              {actionLoading.assignSupervisor ? 'Assigning...' : 'Assign'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        title={confirmTitle}
        message={confirmMessage}
        onConfirm={onConfirm}
        onCancel={onCancelConfirm}
      />
      <ReasonModal
        open={reasonOpen}
        title={reasonTitle}
        message={reasonMessage}
        confirmLabel="Submit"
        onConfirm={onSubmitReason}
        onCancel={onCancelReason}
      />
    </>
  );
}
