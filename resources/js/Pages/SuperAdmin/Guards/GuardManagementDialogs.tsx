import { safeRoute } from '@/utils/route';
import React from 'react';
import { router } from '@inertiajs/react';
import { route } from 'ziggy-js';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import type { GuardDetails } from '@/Components/Guards/GuardDetailsModal';
import GuardForm from '@/Components/Guards/GuardForm';
import AssignSiteModal from '@/Components/Guards/AssignSiteModal';
import PromoteGuardModal from '@/Components/HR/PromoteGuardModal';
import ConfirmModal from '@/Components/ConfirmModal';
import GuardDetailsModal from '@/Components/Guards/GuardDetailsModal';
import ReasonModal from '@/Components/ReasonModal';
import { Button } from '@/Components/ui/button';
import { useNotification } from '@/Providers/NotificationProvider';
import { showConfirm } from '@/Components/ui/dialog-service';


interface Supervisor {
  id: number;
  name: string;
}

interface GuardManagementDialogsProps {
  showAdd: boolean;
  setShowAdd: React.Dispatch<React.SetStateAction<boolean>>;
  showEdit: boolean;
  setShowEdit: React.Dispatch<React.SetStateAction<boolean>>;
  selectedGuard: GuardDetails | null;
  setSelectedGuard: React.Dispatch<React.SetStateAction<GuardDetails | null>>;
  selectedGuardDetails: GuardDetails | null;
  setSelectedGuardDetails: React.Dispatch<React.SetStateAction<GuardDetails | null>>;
  showAssign: boolean;
  setShowAssign: React.Dispatch<React.SetStateAction<boolean>>;
  showPromote: boolean;
  setShowPromote: React.Dispatch<React.SetStateAction<boolean>>;
  saving: boolean;
  supervisors: Supervisor[];
  zones: Array<{ id: number; name: string }>;
  payrollGroups: Record<
    string,
    {
      label: string;
      base_salary: number;
      is_position: boolean;
      hierarchy?: string | null;
      level?: number | null;
      access_role?: string | null;
    }
  >;
  submitCreate: (formData: FormData) => void;
  submitUpdate: (formData: FormData) => void;
  handleComplianceUpdate: (
    guardId: number,
    data: { fingerprint_registered?: boolean; uniform_issued?: boolean; equipment_issued?: string[] },
  ) => Promise<void>;
  showSupervisor: boolean;
  setShowSupervisor: React.Dispatch<React.SetStateAction<boolean>>;
  selectedGuardIds: number[];
  setSelectedGuardIds: React.Dispatch<React.SetStateAction<number[]>>;
  selectedSupervisorId: string;
  setSelectedSupervisorId: React.Dispatch<React.SetStateAction<string>>;
  actionLoading: Record<string, boolean>;
  setActionLoading: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  confirmOpen: boolean;
  setConfirmOpen: React.Dispatch<React.SetStateAction<boolean>>;
  confirmTitle: string;
  confirmMessage: string;
  confirmAction: () => void;
  reasonOpen: boolean;
  setReasonOpen: React.Dispatch<React.SetStateAction<boolean>>;
  reasonTitle: string;
  reasonMessage: string;
  reasonSubmit: ((reason: string) => void) | null;
  importOpen: boolean;
  setImportOpen: React.Dispatch<React.SetStateAction<boolean>>;
  importFile: File | null;
  setImportFile: React.Dispatch<React.SetStateAction<File | null>>;
  importProcessing: boolean;
  importAllowUpdates: boolean;
  setImportAllowUpdates: React.Dispatch<React.SetStateAction<boolean>>;
  handleImport: () => void;
  downloadTemplate: () => void;
  push: ReturnType<typeof useNotification>['push'];
}

export default function GuardManagementDialogs({
  showAdd,
  setShowAdd,
  showEdit,
  setShowEdit,
  selectedGuard,
  setSelectedGuard,
  selectedGuardDetails,
  setSelectedGuardDetails,
  showAssign,
  setShowAssign,
  showPromote,
  setShowPromote,
  saving,
  supervisors,
  zones,
  payrollGroups,
  submitCreate,
  submitUpdate,
  handleComplianceUpdate,
  showSupervisor,
  setShowSupervisor,
  selectedGuardIds,
  setSelectedGuardIds,
  selectedSupervisorId,
  setSelectedSupervisorId,
  actionLoading,
  setActionLoading,
  confirmOpen,
  setConfirmOpen,
  confirmTitle,
  confirmMessage,
  confirmAction,
  reasonOpen,
  setReasonOpen,
  reasonTitle,
  reasonMessage,
  reasonSubmit,
  importOpen,
  setImportOpen,
  importFile,
  setImportFile,
  importProcessing,
  importAllowUpdates,
  setImportAllowUpdates,
  handleImport,
  downloadTemplate,
  push,
}: GuardManagementDialogsProps) {
  return (
    <>
      {/* Add Guard Modal */}
      <Modal show={showAdd} onClose={() => setShowAdd(false)} maxWidth="2xl">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <IconMapper name="UserPlus" size={20} className="text-red-600 dark:text-red-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Add Guard</h2>
          </div>
          <GuardForm
            initialData={{ status: 'active', guard_type: 'permanent' }}
            supervisors={supervisors}
            payrollGroups={payrollGroups}
            canManagePayrollGroup
            onSubmit={submitCreate}
            canAssignSupervisor={true}
            processing={saving}
            errors={{}}
            hideCancel={false}
            onCancel={() => setShowAdd(false)}
          />
        </div>
      </Modal>

      {/* Edit Guard Modal */}
      <Modal show={showEdit} onClose={() => setShowEdit(false)} maxWidth="2xl">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-900">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <IconMapper name="Pencil" size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Edit Guard</h2>
          </div>
          {selectedGuard && (
            <GuardForm
              initialData={{
                ...selectedGuard,
                position_paygroup: selectedGuard.position_paygroup ?? undefined,
              }}
              supervisors={supervisors}
              payrollGroups={payrollGroups}
              canManagePayrollGroup
              onSubmit={submitUpdate}
              canAssignSupervisor={true}
              processing={saving}
              errors={{}}
              hideCancel={false}
              onCancel={() => setShowEdit(false)}
            />
          )}
        </div>
      </Modal>

      {/* Guard Details Modal */}
      <GuardDetailsModal
        open={!!selectedGuardDetails}
        onClose={() => setSelectedGuardDetails(null)}
        guard={selectedGuardDetails}
        onEdit={
          selectedGuardDetails
            ? () => {
                setSelectedGuard(selectedGuardDetails);
                setSelectedGuardDetails(null);
                setShowEdit(true);
              }
            : undefined
        }
        onAssign={
          selectedGuardDetails
            ? () => {
                setSelectedGuard(selectedGuardDetails);
                setSelectedGuardDetails(null);
                setShowAssign(true);
              }
            : undefined
        }
        scope="superadmin"
        onComplianceUpdate={handleComplianceUpdate}
      />

      {/* Assign to Site Modal */}
      <AssignSiteModal
        open={showAssign}
        onClose={() => setShowAssign(false)}
        guardId={selectedGuard?.id ?? null}
        zones={zones}
        scope="superadmin"
        onSuccess={() => {
          push('Guard assigned to site', 'success');
          router.reload();
        }}
      />

      {/* Promote Guard Modal */}
      <PromoteGuardModal
        open={showPromote}
        guard={selectedGuard}
        zones={zones}
        routeName="admin.guards.promote"
        positions={Object.fromEntries(
          Object.entries(payrollGroups)
            .filter(([, group]) => group.is_position)
            .map(([key, group]) => [
              key,
              {
                label: group.label,
                hierarchy: group.hierarchy ?? null,
                level: group.level ?? null,
                access_role: group.access_role ?? null,
              },
            ]),
        )}
        onClose={() => setShowPromote(false)}
        onSuccess={() => push('Guard promoted')}
      />

      {/* Assign Supervisor Modal */}
      <Modal show={showSupervisor} onClose={() => setShowSupervisor(false)} maxWidth="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const targetIds =
              selectedGuardIds.length > 0 ? selectedGuardIds : selectedGuard?.id ? [selectedGuard.id] : [];
            if (!targetIds.length || !selectedSupervisorId) return;
            setActionLoading((prev) => ({ ...prev, assignSupervisor: true }));
            router.post(
              safeRoute('guards.assign-supervisor'),
              {
                guard_ids: targetIds,
                supervisor_id: Number(selectedSupervisorId),
              },
              {
                preserveScroll: true,
                onFinish: () => setActionLoading((prev) => ({ ...prev, assignSupervisor: false })),
                onSuccess: () => {
                  setShowSupervisor(false);
                  setSelectedGuardIds([]);
                  router.reload();
                  push('Supervisor assigned', 'success');
                },
                onError: (errs) => {
                  push(Object.values(errs)[0] || 'Failed to assign supervisor', 'error');
                },
              },
            );
          }}
          className="p-4 sm:p-6 space-y-4 bg-white dark:bg-gray-900"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <IconMapper name="UserPlus" size={20} className="text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Assign Supervisor</h3>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Supervisor</label>
            <select
              value={selectedSupervisorId}
              onChange={(e) => setSelectedSupervisorId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            >
              <option value="">Select supervisor...</option>
              {supervisors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowSupervisor(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={actionLoading.unassignSupervisor}
              onClick={async () => {
                const targetIds =
                  selectedGuardIds.length > 0 ? selectedGuardIds : selectedGuard?.id ? [selectedGuard.id] : [];
                if (!targetIds.length) return;
                if (!await showConfirm('Unassign supervisor from selected guard(s)?')) return;
                setActionLoading((prev) => ({ ...prev, unassignSupervisor: true }));
                router.post(
                  safeRoute('guards.unassign-supervisor'),
                  { guard_ids: targetIds },
                  {
                    preserveScroll: true,
                    onFinish: () => setActionLoading((prev) => ({ ...prev, unassignSupervisor: false })),
                    onSuccess: () => {
                      setShowSupervisor(false);
                      setSelectedGuardIds([]);
                      router.reload();
                      push('Supervisor unassigned', 'success');
                    },
                    onError: (errs) => {
                      push(Object.values(errs)[0] || 'Failed to unassign supervisor', 'error');
                    },
                  },
                );
              }}
              className="text-yellow-600 border-yellow-600 hover:bg-yellow-50"
            >
              {actionLoading.unassignSupervisor ? (
                <>
                  <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" /> Unassigning...
                </>
              ) : (
                'Unassign'
              )}
            </Button>
            <Button
              type="submit"
              disabled={!selectedSupervisorId || actionLoading.assignSupervisor}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {actionLoading.assignSupervisor ? (
                <>
                  <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" /> Assigning...
                </>
              ) : (
                'Assign'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm & Reason Modals */}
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
      <ReasonModal
        open={reasonOpen}
        title={reasonTitle}
        message={reasonMessage}
        confirmLabel="Submit"
        onConfirm={(reason) => {
          setReasonOpen(false);
          reasonSubmit && reasonSubmit(reason);
        }}
        onCancel={() => setReasonOpen(false)}
      />

      {/* Bulk Import Modal */}
      <Modal show={importOpen} onClose={() => setImportOpen(false)} maxWidth="md">
        <div className="p-4 sm:p-6 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <IconMapper name="Upload" size={20} className="text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Bulk Import Guards</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Upload Excel file to import multiple guards</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Template</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Download the Excel template with the correct format for bulk importing guards.
              </p>
              <Button variant="outline" onClick={downloadTemplate} className="w-full">
                <IconMapper name="Download" size={16} className="mr-2" />
                Download Template
              </Button>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">Upload File</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Select an Excel file (.xlsx or .xls) with guard data.
              </p>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-gray-700 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-purple-100 file:text-purple-700 dark:file:bg-purple-900/30 dark:file:text-purple-300 hover:file:bg-purple-200 dark:hover:file:bg-purple-900/50"
              />
            </div>

            <label className="flex items-start gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <input
                type="checkbox"
                checked={importAllowUpdates}
                onChange={(e) => setImportAllowUpdates(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-purple-600 focus:ring-purple-500"
              />
              <div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Update existing guards when duplicates are found
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  If unchecked, duplicate rows will be skipped.
                </div>
              </div>
            </label>
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleImport}
                disabled={!importFile || importProcessing}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {importProcessing ? (
                  <>
                    <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <IconMapper name="Upload" size={16} className="mr-2" />
                    Import Guards
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
