export type GatewayStatus = 'pending' | 'failed' | 'success' | 'unknown' | string;

export interface ReconciliationInvoiceRef {
  id: number;
  invoice_number: string | null;
  client_name: string | null;
  total_amount: number | string;
  status: string;
}

export interface ReconciliationPayment {
  id: number;
  invoice_id: number;
  amount: number | string;
  payment_date: string | null;
  payment_method: string | null;
  reference: string | null;
  gateway_name: string | null;
  gateway_transaction_id: string | null;
  gateway_status: GatewayStatus | null;
  gateway_reference: string | null;
  gateway_paid_at: string | null;
  created_at: string;
  invoice?: ReconciliationInvoiceRef | null;
  recorded_by?: { id: number; name: string } | null;
}

export interface ReconciliationSummary {
  pending: number;
  failed: number;
  pending_amount: number;
  failed_amount: number;
}

export interface ReconciliationFilters {
  status: string;
  gateway: string;
  search: string;
}

export interface PaginatedPayments {
  data: ReconciliationPayment[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  links: Array<{ url: string | null; label: string; active: boolean }>;
}
