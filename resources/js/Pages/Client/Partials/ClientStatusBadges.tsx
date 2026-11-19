import React from 'react';

// ===================================================================
// Shared badge components for the Client Portal
// Replaces duplicated StatusBadge, SeverityBadge, PriorityBadge,
// and CategoryBadge across all client pages.
// ===================================================================

// ── Status Badge (used by tickets, invoices, shifts, clients, sites) ──
interface StatusBadgeProps {
  status: string;
}

const statusColors: Record<string, string> = {
  open: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  'in-progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  resolved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  closed: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  paid: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  active: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  inactive: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  suspended: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  scheduled: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  present: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  late: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const formatted = status.replace('_', ' ').replace('-', ' ');
  const display = formatted.charAt(0).toUpperCase() + formatted.slice(1);

  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[status] || statusColors.closed}`}>
      {display}
    </span>
  );
}

// ── Severity Badge (used by incidents/reports) ──
interface SeverityBadgeProps {
  severity: string;
}

const severityColors: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  low: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
};

export function SeverityBadge({ severity }: SeverityBadgeProps) {
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${severityColors[severity] || severityColors.medium}`}>
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </span>
  );
}

// ── Priority Badge (used by support tickets) ──
interface PriorityBadgeProps {
  priority: string;
}

const priorityColors: Record<string, string> = {
  low: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[priority] || priorityColors.low}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}

// ── Category Badge (used by support tickets) ──
interface CategoryBadgeProps {
  category: string;
}

const categoryColors: Record<string, string> = {
  technical: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  billing: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  security: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
  general: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
};

export function CategoryBadge({ category }: CategoryBadgeProps) {
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${categoryColors[category] || categoryColors.general}`}>
      {category.charAt(0).toUpperCase() + category.slice(1)}
    </span>
  );
}

// ── Site Type Badge ──
interface SiteTypeBadgeProps {
  type: string;
}

const siteTypeColors: Record<string, string> = {
  site: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  office: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  warehouse: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  residential: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
};

const siteTypeLabels: Record<string, string> = {
  site: 'Site',
  office: 'Office',
  warehouse: 'Warehouse',
  residential: 'Residential',
};

export function SiteTypeBadge({ type }: SiteTypeBadgeProps) {
  return (
    <span className={`px-2 py-1 rounded text-xs font-medium ${siteTypeColors[type] || siteTypeColors.site}`}>
      {siteTypeLabels[type] || type}
    </span>
  );
}
