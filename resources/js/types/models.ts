// ===================================================================
// Shared Domain Model Types
// ===================================================================
// This file provides canonical TypeScript interfaces for all major
// domain models used across modules. Every page/hook should import
// from here rather than defining inline or using `any`.
// ===================================================================

export interface Guard {
  id: number;
  name: string;
  employee_id: string;
  status: 'active' | 'inactive' | 'suspended' | 'dismissed' | 'absconded';
  guard_type: 'permanent' | 'standby' | 'reliever';
  phone?: string | null;
  email?: string | null;
  supervisor_id?: number | null;
  client_id?: number | null;
  default_off_day?: number | null;
  avatar_url?: string | null;
  current_site?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Client {
  id: number;
  name: string;
  status: string;
  email?: string | null;
  phone?: string | null;
  contact_person?: string | null;
  address?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ClientSite {
  id: number;
  name: string;
  client_id: number;
  status: 'active' | 'inactive';
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Zone {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  status: 'active' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

export interface Shift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  type?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Attendance {
  id: number;
  guard_id: number;
  status: string;
  check_in?: string | null;
  check_out?: string | null;
  date: string;
  site_id?: number | null;
  shift_id?: number | null;
  guard?: Guard;
  site?: ClientSite;
  shift?: Shift;
  created_at?: string;
}

export interface Down {
  id: number;
  guard_id: number;
  reason: string;
  status: 'open' | 'covered' | 'resolved';
  start_date: string;
  end_date?: string | null;
  shift_id?: number | null;
  guard?: Guard;
  shift?: Shift;
  created_at?: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  client_id: number;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string;
  issued_date: string;
  client?: Client;
  items?: InvoiceItem[];
  created_at?: string;
  updated_at?: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Expense {
  id: number;
  description: string;
  amount: number;
  category: string;
  status: 'pending' | 'approved' | 'rejected';
  requested_by: number;
  approved_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Budget {
  id: number;
  name: string;
  amount: number;
  spent: number;
  remaining: number;
  fiscal_year: string;
  status: 'active' | 'closed' | 'pending';
  created_at?: string;
  updated_at?: string;
}

export interface Requisition {
  id: number;
  title: string;
  description?: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed';
  requested_by: number;
  approved_by?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Document {
  id: number;
  name: string;
  file_path: string;
  file_type: string;
  file_size: number;
  category_id?: number | null;
  uploader_id: number;
  created_at?: string;
  updated_at?: string;
}

export interface DocumentCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  parent_id?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface Camera {
  id: number;
  name: string;
  rtsp_url?: string;
  status: 'online' | 'offline' | 'error';
  site_id?: number;
  zone_id?: number;
  location?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  assigned_to?: number | null;
  created_by: number;
  created_at?: string;
  updated_at?: string;
}

export interface Alert {
  id: number;
  type: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  assigned_to?: number | null;
  created_at?: string;
  resolved_at?: string;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  type: 'text' | 'emergency' | 'system';
  sender?: {
    id: number;
    name: string;
    avatar_url?: string;
  };
  created_at: string;
}

export interface ChatSession {
  id: number;
  title?: string;
  status: 'active' | 'closed';
  participants: number[];
  last_message?: ChatMessage;
  created_at: string;
  updated_at: string;
}

export interface ClientPayment {
  id: number;
  client_id: number;
  invoice_id?: number;
  amount: number;
  method: string;
  reference: string;
  status: 'pending' | 'completed' | 'failed';
  paid_at?: string;
  client?: Client;
  created_at?: string;
}

export interface LoyaltyRule {
  id: number;
  name: string;
  points_multiplier: number;
  is_active: boolean;
  created_at?: string;
}

export interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  start: string;
  end?: string;
  type: string;
  all_day?: boolean;
  created_by: number;
  created_at?: string;
}
