// ===================================================================
// Navigation core types and shared utilities
// ===================================================================

import { route } from 'ziggy-js';
import { safeRoute } from '@/utils/route';

export interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  requiredRole?: string;
  requiredPermission?: string;
}

export interface NavSection {
  title: string;
  items: NavItem[];
  collapsible?: boolean;
}

export interface LayoutContext {
  roles: string[];
  isSuperAdmin: boolean;
  isAdminUser: boolean;
  isClientUser: boolean;
  isOpsManager: boolean;
  counters: Record<string, any>;
}

export interface LayoutShellConfig {
  sidebarTitle: string;
  sidebarIcon: string;
  showScanner: boolean;
  showBudget: boolean;
  showRequisition: boolean;
  showTasks: boolean;
  isSuperAdmin: boolean;
  aiContext: string;
}

/**
 * Helper to create a badge value from a counter, returning undefined
 * when the value is falsy (so the badge doesn't render).
 */
export function badgeFromCounter(counters: Record<string, any>, key: string): string | undefined {
  const n = Number(counters?.[key] || 0);
  return n > 0 ? String(n) : undefined;
}

/**
 * Compute a numeric badge from counters, returning undefined if 0.
 */
export function numericBadge(counters: Record<string, any>, key: string): number | undefined {
  const n = Number(counters?.[key] || 0);
  return n > 0 ? n : undefined;
}

export { route, safeRoute };
