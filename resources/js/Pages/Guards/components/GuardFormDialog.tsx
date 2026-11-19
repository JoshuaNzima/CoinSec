import React from 'react';
import IconMapper from '@/Components/IconMapper';
import Modal from '@/Components/Modal';
import GuardForm from '@/Components/Guards/GuardForm';
import type { GuardFormData } from '@/types/guards';

/**
 * The create / edit guard dialog.
 *
 * It wraps the shared `GuardForm` so both surfaces edit a guard the same way:
 * the form owns the fields and the client-side validation, this dialog owns the
 * title, the icon and the modal chrome. The caller supplies the body builder
 * through `onSubmit`, because the endpoint differs by mode and the form posts
 * `FormData` for the photo.
 */
export default function GuardFormDialog({
  open,
  heading,
  initialData,
  supervisors,
  payrollGroups,
  canManagePayrollGroup = false,
  canAssignSupervisor,
  processing,
  onSubmit,
  onCancel,
}: {
  open: boolean;
  heading: string;
  initialData: Partial<GuardFormData> & { photo_url?: string };
  supervisors: { id: number; name: string }[];
  payrollGroups?: Record<string, { label: string; base_salary: number; is_position: boolean }>;
  canManagePayrollGroup?: boolean;
  canAssignSupervisor: boolean;
  processing: boolean;
  onSubmit: (data: FormData) => void;
  onCancel: () => void;
}) {
  const isEditing = Boolean(initialData.id);

  return (
    <Modal show={open} onClose={onCancel} maxWidth="2xl">
      <div className="bg-white p-4 dark:bg-gray-900 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div
            className={`rounded-lg p-2 ${
              isEditing ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-red-100 dark:bg-red-900/30'
            }`}
          >
            <IconMapper
              name={isEditing ? 'Pencil' : 'UserPlus'}
              size={20}
              className={isEditing ? 'text-blue-600 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}
            />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{heading}</h2>
        </div>

        <GuardForm
          initialData={initialData}
          supervisors={supervisors}
          payrollGroups={payrollGroups}
          canManagePayrollGroup={canManagePayrollGroup}
          onSubmit={onSubmit}
          canAssignSupervisor={canAssignSupervisor}
          processing={processing}
          errors={{}}
          hideCancel={false}
          onCancel={onCancel}
        />
      </div>
    </Modal>
  );
}
