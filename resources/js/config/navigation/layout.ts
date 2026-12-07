// ===================================================================
// Layout configuration per role
// ===================================================================

import { LayoutShellConfig } from './config';

/**
 * Return AppShellLayout props for a given role set.
 * Replaces all 15+ thin wrapper files with a single lookup.
 */
export function getLayoutConfig(roles: string[], _counters?: Record<string, unknown>): LayoutShellConfig {
  if (roles.includes('super_admin')) {
    return {
      sidebarTitle: 'Super Admin',
      sidebarIcon: 'Shield',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: true,
      aiContext: 'superadmin',
    };
  }

  if (roles.includes('admin')) {
    return {
      sidebarTitle: 'Admin',
      sidebarIcon: 'LayoutDashboard',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'admin',
    };
  }

  if (roles.includes('control_room_operator') || roles.includes('operations_officer')) {
    return {
      sidebarTitle: 'Control Room',
      sidebarIcon: 'Activity',
      showScanner: true,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'control-room',
    };
  }

  if (roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'].includes(r))) {
    return {
      sidebarTitle: 'Finance',
      sidebarIcon: 'DollarSign',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'finance',
    };
  }

  if (roles.some((r) => ['hr', 'human_resources', 'hr_manager'].includes(r))) {
    return {
      sidebarTitle: 'Human Resources',
      sidebarIcon: 'Users2',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'hr',
    };
  }

  if (roles.includes('operations_manager')) {
    return {
      sidebarTitle: 'Field Ops',
      sidebarIcon: 'MapPin',
      showScanner: true,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'operations',
    };
  }

  if (roles.some((r) => ['asset_manager', 'assets_manager'].includes(r))) {
    return {
      sidebarTitle: 'Assets',
      sidebarIcon: 'Boxes',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'assets',
    };
  }

  if (roles.some((r) => ['supervisor', 'sergeant'].includes(r))) {
    return {
      sidebarTitle: 'Supervisor',
      sidebarIcon: 'UserCheck',
      showScanner: true,
      showBudget: false,
      showRequisition: false,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'supervisor',
    };
  }

  if (roles.includes('zone_commander')) {
    return {
      sidebarTitle: 'Zone Commander',
      sidebarIcon: 'MapPin',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'zone-commander',
    };
  }

  if (roles.some((role) => ['trainer', 'training'].includes(role))) {
    return {
      sidebarTitle: 'Training',
      sidebarIcon: 'GraduationCap',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'training',
    };
  }

  if (roles.some((r) => ['front_desk', 'assistant'].includes(r))) {
    return {
      sidebarTitle: 'Assistant',
      sidebarIcon: 'users-2',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'front-desk',
    };
  }

  if (roles.includes('marketing')) {
    return {
      sidebarTitle: 'Marketing',
      sidebarIcon: 'megaphone',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'marketing',
    };
  }

  if (roles.some((r) => ['business_dev', 'business_development', 'bdo'].includes(r))) {
    return {
      sidebarTitle: 'Business Dev',
      sidebarIcon: 'Briefcase',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'business-dev',
    };
  }

  if (roles.some((r) => ['front_office', 'executive_assistant', 'receptionist'].includes(r))) {
    return {
      sidebarTitle: 'Front Office',
      sidebarIcon: 'ClipboardList',
      showScanner: false,
      showBudget: true,
      showRequisition: true,
      showTasks: true,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'front-office',
    };
  }

  if (roles.includes('client')) {
    return {
      sidebarTitle: 'Client Portal',
      sidebarIcon: 'Building2',
      showScanner: false,
      showBudget: false,
      showRequisition: false,
      showTasks: false,
      isSuperAdmin: false,
      aiContext: 'client',
    };
  }

  if (roles.some((r) => ['task_tracker', 'task_manager'].includes(r))) {
    return {
      sidebarTitle: 'Task Tracker',
      sidebarIcon: 'check-square',
      showScanner: false,
      showBudget: false,
      showRequisition: false,
      showTasks: false,
      isSuperAdmin: roles.includes('super_admin'),
      aiContext: 'task-tracker',
    };
  }

  // Fallback
  return {
    sidebarTitle: 'Dashboard',
    sidebarIcon: 'LayoutDashboard',
    showScanner: false,
    showBudget: true,
    showRequisition: true,
    showTasks: true,
    isSuperAdmin: false,
    aiContext: 'default',
  };
}

/**
 * Resolve the appropriate profile route for the user's primary role/path prefix.
 */
export function getProfileRoute(roles: string[]): string {
  const p = typeof window !== 'undefined' ? window.location.pathname : '';

  if (p.startsWith('/superadmin')) return 'superadmin.profile';
  if (p.startsWith('/admin/front-desk')) return 'admin.front-desk.profile';
  if (p.startsWith('/admin/marketing')) return 'admin.marketing.profile';
  if (p.startsWith('/admin/business-dev')) return 'admin.business-dev.profile';
  if (p.startsWith('/admin')) return 'admin.profile';
  if (p.startsWith('/control-room')) return 'control-room.profile';
  if (p.startsWith('/operations')) return 'operations.profile';
  if (p.startsWith('/finance')) return 'finance.profile' as unknown as string;
  if (p.startsWith('/hr')) return 'hr.profile';
  if (p.startsWith('/assets')) return 'assets.profile';
  if (p.startsWith('/training')) return 'training.profile';
  if (p.startsWith('/front-office')) return 'front-office.profile';
  if (p.startsWith('/zone')) return 'zone.profile';
  if (p.startsWith('/supervisor')) return 'supervisor.profile';
  if (p.startsWith('/client')) return 'client.profile';

  return 'profile.dashboard';
}

/**
 * Human-readable display label for the user's primary role.
 */
export function getRoleDisplay(roles: string[]): string {
  const r = roles.length > 0 ? roles[0].replace(/_/g, ' ') : 'User';
  return r.charAt(0).toUpperCase() + r.slice(1);
}

/**
 * AI assistant context string per role area.
 */
export function getAIContext(roles: string[]): string {
  if (roles.includes('super_admin')) return 'superadmin';
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('control_room_operator') || roles.includes('operations_officer')) return 'control-room';
  if (roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'].includes(r)))
    return 'finance';
  if (roles.some((r) => ['hr', 'human_resources', 'hr_manager'].includes(r))) return 'hr';
  if (roles.includes('operations_manager') || roles.includes('operations_officer')) return 'operations';
  if (roles.some((r) => ['asset_manager', 'assets_manager'].includes(r))) return 'assets';
  if (roles.some((r) => ['supervisor', 'sergeant'].includes(r))) return 'supervisor';
  if (roles.includes('zone_commander')) return 'zone-commander';
  if (roles.some((role) => ['trainer', 'training'].includes(role))) return 'training';
  if (roles.some((r) => ['business_dev', 'business_development'].includes(r))) return 'business-dev';
  if (roles.includes('client')) return 'client';
  if (roles.some((r) => ['front_office', 'executive_assistant', 'receptionist'].includes(r))) return 'front-office';
  if (roles.includes('marketing')) return 'marketing';
  return 'default';
}
