import type { ReactNode } from 'react';

// ===================================================================
// Core User & Auth Types
// ===================================================================

export interface User {
  id: number;
  name: string;
  email: string;
  email_verified_at?: string;
  phone?: string | null;
  employee_id?: string | null;
  roles?: string[];
  guard_id?: number | null;
  permissions?: string[];
  avatar_url?: string | null;
  profile_photo_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthPageProps {
  auth: { user: User };
  roleContext?: {
    required: boolean;
    activeRole: string | null;
    roles: string[];
    availableRoles: string[];
  } | null;
  appName?: string;
  weeklyTasks?: any[];
  isExecutiveAssistant?: boolean;
  errors?: Record<string, string>;
  flash?: { success?: string; error?: string; info?: string };
  /**
   * The flash messages the layout renders as toasts.
   *
   * Every controller's `withSuccess()` / `withError()` writes here - `flash`
   * above only carries a message a controller set with `->with('success', ...)`
   * directly, so a dialog that wants to repeat what a write reported reads
   * this list, which is where the message actually is.
   */
  toasts?: { id?: string; type?: string; message: string }[];
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & AuthPageProps;

// ===================================================================
// Location & Geometry
// ===================================================================

export interface Location {
  lat: number;
  lng: number;
}

// ===================================================================
// Flag
// ===================================================================

export interface Flag {
  id: number;
  title: string;
  description: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string;
  updated_at: string;
  reporter_name: string;
  location?: Location;
  repeat_occurrence: number;
  last_occurred_at?: string;
  incident_date: string;
  evidence_urls?: string[];
  witnesses?: string[];
  resolution_notes?: string;
  assigned_to?: number;
  site?: {
    id: number;
    name: string;
  };
}

// ===================================================================
// Events / Incidents
// ===================================================================

export interface Event {
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  location?: Location;
  site?: string;
  timestamp: string;
  guard?: {
    id: number;
    name: string;
    status: string;
  };
}

// ===================================================================
// Site
// ===================================================================

export interface Site {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  location: Location;
  guards: number;
  alerts: number;
  lastUpdate: string;
}

// ===================================================================
// Layout / Navigation
// ===================================================================

export interface AuthenticatedLayoutProps {
  user?: User;
  header?: ReactNode;
  children: ReactNode;
}

// Re-export model types for convenience
export type {
  Guard,
  Client,
  ClientSite,
  Zone,
  Shift,
  Attendance,
  Down,
  Invoice,
  InvoiceItem,
  Expense,
  Budget,
  Requisition,
  Document,
  DocumentCategory,
  Camera,
  Ticket,
  Alert,
  ChatMessage,
  ChatSession,
  ClientPayment,
  LoyaltyRule,
  CalendarEvent,
} from './models';
