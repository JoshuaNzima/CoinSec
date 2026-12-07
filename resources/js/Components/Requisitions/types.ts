export type UserLite = { id: number; name: string };

export type UserReference = number | UserLite | null | undefined;

export const getUserReferenceId = (user: UserReference): number | null => {
  if (typeof user === 'number') return user;
  return user?.id ?? null;
};

export const getRequesterLabel = (requestedBy: UserReference, requester?: UserLite | null): string => {
  if (requester?.name) return requester.name;

  const referencedUser = typeof requestedBy === 'object' && requestedBy ? requestedBy : null;
  if (referencedUser?.name) return referencedUser.name;

  const id = getUserReferenceId(requestedBy);
  return id === null ? '-' : `User #${id}`;
};

export type RequisitionItem = {
  id: number;
  description: string;
  category: string;
  quantity: number | string;
  unit_price: number | string | null;
  amount: number | string;
  status: string;
  approved_by?: number | null;
  approved_at?: string | null;
  disbursed_by?: number | null;
  disbursed_at?: string | null;
  notes_admin?: string | null;
  notes_disbursement?: string | null;
  approvedBy?: UserLite | null;
  disbursedBy?: UserLite | null;
};

export type RequisitionAttachment = {
  id: number;
  original_name: string;
  uploaded_by?: number;
  uploadedBy?: UserLite | null;
};

export type RequisitionDetail = {
  id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  budget_id?: number | null;
  budget?: { id: number; name: string } | null;
  amount?: number | string | null;
  status: string;
  requested_by: UserReference;
  created_at: string;
  updated_at?: string | null;
  needed_by?: string | null;
  approved_by?: number | null;
  disbursed_by?: number | null;
  notes_admin?: string | null;
  notes_disbursement?: string | null;
  requestedBy?: UserLite | null;
  approvedBy?: UserLite | null;
  disbursedBy?: UserLite | null;
  batch?: { id: number; status: string } | null;
  attachments: RequisitionAttachment[];
  items: RequisitionItem[];
};

export type RequisitionForm = {
  budget_id: string;
  title: string;
  description: string;
  needed_by: string;
  amount: string;
};

export type EditRequisitionForm = RequisitionForm & { category: string };
export type AdminForm = { notes_admin: string };
export type DisburseForm = { notes_disbursement: string };
export type AttachmentForm = { attachments: File[] };
