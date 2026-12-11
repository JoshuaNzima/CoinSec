import React, { PropsWithChildren, ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import AppShellLayout from '@/Layouts/AppShellLayout';
import ClientLayout from '@/Layouts/ClientLayout';
import { getNavConfig, getProfileRoute, getRoleDisplay, getLayoutConfig, LayoutContext } from '@/config/navigation';
import useCounters from '@/Hooks/useCounters';
import { User, PageProps } from '@/types';

interface AuthenticatedProps {
  user?: User;
  header?: ReactNode;
  children: ReactNode;
  showQrScanner?: boolean;
}

/**
 * Extract a flat string array of role names from the raw roles data
 * (which can be strings or objects with a `name` property).
 */
function extractRoles(rawRoles: unknown): string[] {
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles
    .map((r: unknown) => (typeof r === 'string' ? r : ((r as { name?: string })?.name ?? '')))
    .filter(Boolean);
}

export default function AuthenticatedLayout({ user, header, children, showQrScanner }: AuthenticatedProps) {
  const page = usePage<PageProps>();
  const resolvedUser = user || page.props.auth.user;

  const rawRoles = page.props.roleContext?.roles ?? resolvedUser?.roles ?? [];
  const roles = extractRoles(rawRoles);
  const layoutUser = resolvedUser ? { ...resolvedUser, roles } : resolvedUser;

  const showsAttendanceSummary = roles.includes('supervisor') || roles.includes('sergeant');
  // The shell renders nav badges from the 'sidebar' scope; supervisor/sergeant
  // roles also render the "Today's Attendance" summary, which needs the
  // heavier 'attendance' scope. Both are fetched in a single request.
  const { counters } = useCounters(
    undefined,
    showsAttendanceSummary ? (['sidebar', 'attendance'] as const) : 'sidebar',
  );

  const ctx: LayoutContext = {
    roles,
    isSuperAdmin: roles.includes('super_admin'),
    isAdminUser: roles.includes('admin') || roles.includes('super_admin'),
    isClientUser: roles.includes('client'),
    isOpsManager: roles.includes('operations_manager'),
    counters,
  };

  // Extract title from header prop safely
  const title = (() => {
    if (typeof header === 'string') return header;
    if (React.isValidElement(header)) {
      const child = header.props as { children?: ReactNode };
      if (typeof child.children === 'string') return child.children;
    }
    return 'Dashboard';
  })();

  const config = getLayoutConfig(roles);

  // Attendance summary for supervisor/sergeant roles
  const attendanceSummary = showsAttendanceSummary
    ? [
        {
          label: 'Checked In',
          value: counters?.attendance_checked_in_today ?? 0,
          icon: 'LogIn',
          color: 'text-emerald-400',
        },
        { label: 'Absent', value: counters?.attendance_absent_today ?? 0, icon: 'XCircle', color: 'text-red-400' },
        {
          label: 'Covered',
          value: counters?.attendance_covered_today ?? 0,
          icon: 'UserCheck',
          color: 'text-blue-400',
        },
      ]
    : undefined;

  // Client users get the sidebar-free portal layout (dashboard hub + top bar nav)
  if (ctx.isClientUser && !ctx.isAdminUser) {
    return (
      <ClientLayout title={title} user={layoutUser}>
        {children}
      </ClientLayout>
    );
  }

  return (
    <AppShellLayout
      title={title}
      user={layoutUser}
      sidebarTitle={config.sidebarTitle}
      sidebarIcon={config.sidebarIcon}
      navSections={getNavConfig(ctx)}
      profileRoute={getProfileRoute(roles)}
      roleDisplay={getRoleDisplay(roles)}
      aiContext={config.aiContext}
      isSuperAdmin={config.isSuperAdmin}
      showScanner={showQrScanner ?? config.showScanner}
      showTasks={config.showTasks}
      attendanceSummary={attendanceSummary}
    >
      {children}
    </AppShellLayout>
  );
}
