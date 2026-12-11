/**
 * Shared types for the finance invoice modals (Phase 4.3).
 */

export interface InvoiceLineItemInput {
  id?: number;
  description: string;
  quantity: number;
  unit_price: number | string;
  tax_category?: 'standard' | 'zero_rated' | 'exempt' | null;
  price_includes_vat?: boolean | null;
  tax_rate?: number | string | null;
  tax_amount?: number | string | null;
}

export interface ClientOption {
  id: number;
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  monthly_rate?: number | null;
}

export interface ClientServicesItem {
  description: string;
  quantity: number;
  unit_price: number;
}

export interface CreateInvoiceFormData {
  invoice_number: string;
  client_id: string | number | '';
  client_name: string;
  client_email: string;
  billing_year: number;
  billing_month: number;
  subtotal: number;
  tax_percentage: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  invoice_date: string;
  due_date: string;
  description: string;
  notes: string;
  line_items: InvoiceLineItemInput[];
}

export interface EditInvoiceFormData {
  client_name: string;
  client_email: string;
  subtotal: number;
  tax_percentage: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  invoice_date: string;
  due_date: string;
  description: string;
  notes: string;
  line_items: InvoiceLineItemInput[];
}

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
