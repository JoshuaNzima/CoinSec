export type BudgetRequestStatus = 'pending_admin' | 'needs_revision' | 'pending_release' | 'approved' | 'released';

export interface LinkedFinanceBudget {
  id: number;
  name: string;
  category: string;
  budgeted_amount: number | string;
  fiscal_year: number;
  fiscal_month: number | null;
  status: string;
  spent?: number;
  committed?: number;
  remaining?: number;
}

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
  requested_amount?: number | string | null;
  items?: BudgetRequestItemRecord[];
  created_at: string;
  updated_at: string;
  requested_by: BudgetRequester;
  requestedBy?: BudgetUser | null;
  approvedBy?: BudgetUser | null;
  approved_by?: BudgetUser | null;
  releasedBy?: BudgetUser | null;
  released_by?: BudgetUser | null;
  budget_id?: number | null;
  finance_budget?: LinkedFinanceBudget | null;
  notes_admin?: string | null;
  notes_release?: string | null;
}

export interface BudgetRequestItemRecord {
  id: number;
  description: string;
  estimated_cost: number | string;
  priority: 'low' | 'med' | 'high';
  admin_priority?: 'low' | 'med' | 'high' | null;
  accepted?: boolean | null;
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
  items: Array<{ id: number; accepted: boolean; priority: 'low' | 'med' | 'high' }>;
}

export interface BudgetResubmitForm {
  title: string;
  category: string;
  description: string;
  needed_by: string;
  items: Array<{
    key: string;
    description: string;
    estimated_cost: string;
    priority: 'low' | 'med' | 'high';
  }>;
}
