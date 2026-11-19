/**
 * Shared types and constants for the finance expense (requisition) modals
 * (Phase 4.3).
 */

export type ExpenseStatus = 'pending' | 'approved' | 'rejected';

export type ApprovalStage = 'admin_pending' | 'asset_pending' | 'complete' | 'rejected';

export interface Expense {
  id: number;
  amount: number;
  budget_id: number | null;
  requisition_id?: number | null;
  budget?: { id: number; name: string } | null;
  requisition?: { id: number; title: string } | null;
  category: string;
  description: string | null;
  expense_date: string;
  payment_method: string;
  status: ExpenseStatus;
  approval_stage?: ApprovalStage;
  account_id?: number | null;
  notes?: string | null;
  user?: {
    id: number;
    name: string;
  };
}

export interface ExpenseFormData {
  amount: string;
  budget_id: string;
  requisition_id: string;
  category: string;
  description: string;
  expense_date: string;
  account_id: string;
  payment_method: string;
  notes: string;
}

export interface ExpenseRouteNames {
  approve: string;
  reject: string;
  resubmit: string;
}

export const EXPENSE_CATEGORIES = [
  'general',
  'office_supplies',
  'travel',
  'meals',
  'utilities',
  'maintenance',
  'marketing',
  'equipment',
  'other',
] as const;

export const EXPENSE_PAYMENT_METHODS = ['cash', 'card', 'transfer', 'check'] as const;

export const EXPENSE_STATUSES: ExpenseStatus[] = ['pending', 'approved', 'rejected'];

export function humanize(value: string): string {
  return value.replace(/_/g, ' ');
}

export function humanizeStatus(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function approvalStageLabel(stage?: ApprovalStage): string {
  switch (stage) {
    case 'asset_pending':
      return 'Assets approval';
    case 'complete':
      return 'Complete';
    case 'rejected':
      return 'Rejected';
    default:
      return 'Admin approval';
  }
}
