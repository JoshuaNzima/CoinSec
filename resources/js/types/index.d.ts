// Ambient module declarations for backward compatibility.
// The canonical types live in index.ts (real module).
// This file provides the ambient declaration for the @/types module
// and any global augmentations.

declare module '@/types' {
  import { ReactNode } from 'react';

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
    appName?: string;
    weeklyTasks?: any[];
    isExecutiveAssistant?: boolean;
    errors?: Record<string, string>;
    flash?: { success?: string; error?: string; info?: string };
    /**
     * The flash messages the layout renders as toasts. A controller's
     * `withSuccess()` / `withError()` writes here rather than into `flash`.
     */
    toasts?: { id?: string; type?: string; message: string }[];
  }

  export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & AuthPageProps;

  export interface Location {
    lat: number;
    lng: number;
  }

  export interface Flag {
    id: number;
    title: string;
    description: string;
    priority: 'critical' | 'high' | 'medium' | 'low';
    category: string;
    status: 'open' | 'in_progress' | 'resolved' | 'closed';
  }

  export interface Event {
    type: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    title: string;
    description: string;
    timestamp: string;
  }

  export interface Site {
    id: number;
    name: string;
    status: 'active' | 'inactive';
    location: Location;
  }

  export interface AuthenticatedLayoutProps {
    user?: User;
    header?: ReactNode;
    children: ReactNode;
  }
}

declare module 'stream-browserify';

declare global {
  interface Window {
    axios: any;
    Buffer: typeof Buffer;
    EventEmitter: any;
    Stream: any;
    Echo?: {
      private: (channel: string) => {
        listen: (event: string, handler: (...args: any[]) => void) => void;
        stopListening: (event: string) => void;
      };
      leave: (channel: string) => void;
    };
  }
}
