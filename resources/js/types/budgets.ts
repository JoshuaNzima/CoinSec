export type BudgetRequestStatus = 'pending_admin' | 'needs_revision' | 'pending_release' | 'released';

export interface BudgetUser {
  id: number;
  name: string;
}

export type BudgetRequester = number | BudgetUser;

export interface BudgetRequestRecord {
  id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  status: BudgetRequestStatus;
  needed_by?: string | null;
  amount?: number | string | null;
  created_at: string;
  updated_at: string;
  requested_by: BudgetRequester;
  requestedBy?: BudgetUser | null;
  approvedBy?: BudgetUser | null;
  approved_by?: BudgetUser | null;
  releasedBy?: BudgetUser | null;
  released_by?: BudgetUser | null;
  notes_admin?: string | null;
  notes_release?: string | null;
}

export interface BudgetPaginator {
  data: BudgetRequestRecord[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from: number | null;
  to: number | null;
}

export interface BudgetAdminForm {
  notes_admin: string;
}

export interface BudgetReleaseForm {
  notes_release: string;
}

export interface BudgetResubmitForm {
  title: string;
  description: string;
  needed_by: string;
  amount: string;
}
