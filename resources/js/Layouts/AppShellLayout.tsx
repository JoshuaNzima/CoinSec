import React, { useRef } from 'react';
import { Head, usePage } from '@inertiajs/react';
import { motion } from 'framer-motion';
import IconMapper from '@/Components/IconMapper';
import NotificationBell from '@/Components/Common/NotificationBell';
import AIAssistant from '@/Components/AI/AIAssistant';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import { NavSection, SidebarHeader, UserSection } from '@/Components/Layout';
import ShellHeader from '@/Components/Layout/ShellHeader';
import ShellTasksPanel from '@/Components/Layout/ShellTasksPanel';
import { AnimatedCounter } from '@/Components/ui/AnimatedCounter';
import useGpsAlerts from '@/Hooks/useGpsAlerts';
import { useRealtimeNotifications } from '@/Hooks/useRealtimeNotifications';
import { User, PageProps } from '@/types';
import { NavSection as NavSectionType, getAIContext } from '@/config/navigation';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface AttendanceSummaryItem {
  label: string;
  value: number;
  icon: string;
  color: string;
}

export interface AppShellProps {
  title: string;
  children: React.ReactNode;
  navSections: NavSectionType[];
  profileRoute: string;
  roleDisplay: string;
  sidebarTitle: string;
  sidebarIcon: string;
  aiContext?: string;
  showScanner?: boolean;
  showTasks?: boolean;
  user?: User;
  isSuperAdmin?: boolean;
  headerExtra?: React.ReactNode;
  attendanceSummary?: AttendanceSummaryItem[];
}

/**
 * Extract a flat string array of role names.
 */
function extractRoles(user: User | undefined): string[] {
  const rawRoles = user?.roles ?? [];
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles
    .map((r: unknown) => (typeof r === 'string' ? r : ((r as { name?: string })?.name ?? '')))
    .filter(Boolean);
}

// ===================================================================
// AppShellLayout — the single unified layout
// ===================================================================
export default function AppShellLayout({
  title,
  children,
  navSections,
  profileRoute,
  roleDisplay,
  sidebarTitle,
  sidebarIcon,
  aiContext,
  showScanner = false,
  showTasks = true,
  user: propUser,
  isSuperAdmin = false,
  headerExtra,
  attendanceSummary,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [tasksOpen, setTasksOpen] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);
  const [navigationSearch, setNavigationSearch] = React.useState('');
  const navigationSearchRef = useRef<HTMLInputElement>(null);

  const page = usePage<PageProps>();

  const isAdminWorkspace = sidebarTitle === 'Admin' || sidebarTitle === 'Super Admin';
  const user = propUser || page.props.auth.user;
  const userId = user?.id;
  const roles = extractRoles(user);

  const weeklyTasks = page.props.weeklyTasks ?? [];
  const isExecutiveAssistant = page.props.isExecutiveAssistant ?? false;
  const appName = page.props.appName ?? 'CoinSec';
  const currentPath = page.url.split('?')[0];
  const isSuperAdminPage = currentPath === '/superadmin' || currentPath.startsWith('/superadmin/');
  const isControlRoomWorkspace = sidebarTitle === 'Control Room' || page.url.split('?')[0].startsWith('/control-room/');
  const isFinanceWorkspace = sidebarTitle === 'Finance' || page.url.split('?')[0].startsWith('/finance/');
  const isHrWorkspace =
    sidebarTitle === 'Human Resources' || roles.some((role) => ['hr', 'human_resources', 'hr_manager'].includes(role));
  const isTrainingWorkspace = sidebarTitle === 'Training' || currentPath.startsWith('/training/');
  const isAssetsWorkspace = sidebarTitle === 'Assets' || currentPath.startsWith('/assets/');
  const isLightWorkspace =
    isAdminWorkspace ||
    isControlRoomWorkspace ||
    isFinanceWorkspace ||
    isHrWorkspace ||
    isTrainingWorkspace ||
    isAssetsWorkspace;
  const resolvedAiContext = aiContext || getAIContext(roles);

  useRealtimeNotifications({ userId, userRoles: roles });

  const visibleNavSections = React.useMemo(() => {
    const query = navigationSearch.trim().toLocaleLowerCase();
    if (!isAdminWorkspace || !query) return navSections;

    return navSections
      .map((section) => {
        const items = section.title.toLocaleLowerCase().includes(query)
          ? section.items
          : section.items.filter((item) => item.name.toLocaleLowerCase().includes(query));

        return { ...section, items };
      })
      .filter((section) => section.items.length > 0);
  }, [isAdminWorkspace, navigationSearch, navSections]);

  // GPS alerts are only relevant for control room / operations staff
  const isControlRoomUser = roles.some((r) =>
    [
      'control_room_operator',
      'operations_officer',
      'operations_manager',
      'admin',
      'super_admin',
      'zone_commander',
    ].includes(r),
  );
  useGpsAlerts({ enabled: isControlRoomUser });

  // Mobile detection
  React.useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  React.useEffect(() => {
    if (!isAdminWorkspace) return;

    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping) {
        event.preventDefault();
        navigationSearchRef.current?.focus();
      }
    };

    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, [isAdminWorkspace]);

  // Touch gestures
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchEndX.current - touchStartX.current;
    if (diff > 50) setSidebarOpen(true);
    if (diff < -50) setSidebarOpen(false);
    touchStartX.current = null;
    touchEndX.current = null;
  };

  // isCurrent helper
  const isCurrent = (href: string) => {
    const normalizePath = (value: string) => {
      try {
        return new URL(value, window.location.origin).pathname.replace(/\/+$/, '') || '/';
      } catch {
        return value.replace(/\/+$/, '') || '/';
      }
    };

    const pathname = normalizePath(window.location.pathname);
    const targetPath = normalizePath(href);
    const matches = (candidatePath: string) =>
      pathname === candidatePath || (candidatePath !== '/' && pathname.startsWith(`${candidatePath}/`));

    if (!matches(targetPath)) return false;
    if (pathname === targetPath) return true;

    const hasMoreSpecificMatch = navSections.some((section) =>
      section.items.some((item) => {
        const candidatePath = normalizePath(item.href);
        return candidatePath.length > targetPath.length && matches(candidatePath);
      }),
    );

    return !hasMoreSpecificMatch;
  };

  // Default header actions
  const defaultExtra = (
    <>
      {showTasks && (
        <button
          onClick={() => setTasksOpen(!tasksOpen)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-coin-700 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-coin-200 dark:hover:bg-gray-800"
          title="Toggle Tasks Panel"
          aria-label={tasksOpen ? 'Close tasks panel' : 'Open tasks panel'}
          aria-pressed={tasksOpen}
        >
          <IconMapper name="CheckSquare" size={16} />
        </button>
      )}
    </>
  );

  // ---- Render ----
  return (
    <div
      className={`min-h-screen overflow-x-hidden ${
        isAdminWorkspace
          ? `admin-workspace${isSuperAdminPage ? ' superadmin-workspace' : ''} bg-slate-50 dark:bg-gray-950`
          : isControlRoomWorkspace
            ? 'control-room-workspace bg-slate-50 dark:bg-gray-950'
            : isFinanceWorkspace
              ? 'finance-workspace bg-slate-50 dark:bg-gray-950'
              : isHrWorkspace
                ? 'hr-workspace bg-slate-50 dark:bg-gray-950'
                : isAssetsWorkspace
                  ? 'assets-workspace bg-slate-50 dark:bg-gray-950'
                : isTrainingWorkspace
                  ? 'training-workspace bg-slate-50 dark:bg-gray-950'
                : 'bg-red-50 dark:bg-gray-900'
      }`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <Head title={title} />

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 md:hidden ${
          isLightWorkspace ? 'bg-slate-950/45 dark:bg-black/65' : 'bg-red-900/50 dark:bg-gray-900/70'
        } ${sidebarOpen ? 'block' : 'hidden'}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen || !isMobile ? 0 : '-100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={`fixed left-0 top-0 bottom-0 z-50 flex w-64 flex-col md:translate-x-0 ${
          isLightWorkspace
            ? 'border-r border-gray-200 bg-white text-gray-800 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100'
            : 'bg-red-900 text-white dark:bg-gray-950'
        }`}
      >
        <SidebarHeader
          title={sidebarTitle}
          appName={appName}
          iconName={sidebarIcon}
          variant={
            isAdminWorkspace
              ? 'admin'
              : isHrWorkspace
                ? 'hr'
                : isFinanceWorkspace
                  ? 'finance'
                  : isControlRoomWorkspace
                    ? 'control-room'
                    : isTrainingWorkspace
                      ? 'training'
                      : isAssetsWorkspace
                        ? 'assets'
                      : 'default'
          }
        />

        {isAdminWorkspace && (
          <div
            className={`border-b px-3 py-3 dark:border-gray-800 ${
              isLightWorkspace ? 'border-gray-200' : 'border-red-800/70'
            }`}
          >
            <label htmlFor="admin-navigation-search" className="sr-only">
              Search navigation
            </label>
            <div className="relative">
              <IconMapper
                name="Search"
                size={16}
                className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${
                  isLightWorkspace ? 'text-gray-400 dark:text-gray-500' : 'text-red-200/80'
                }`}
              />
              <input
                ref={navigationSearchRef}
                id="admin-navigation-search"
                type="search"
                value={navigationSearch}
                onChange={(event) => setNavigationSearch(event.target.value)}
                placeholder="Find a page"
                className={`w-full rounded-lg border py-2 pl-9 pr-12 text-sm focus:outline-none focus:ring-2 dark:border-gray-700 dark:bg-gray-900 dark:placeholder:text-gray-500 ${
                  isLightWorkspace
                    ? 'border-gray-200 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-red-700 focus:ring-red-700/20 dark:text-white'
                    : 'border-red-700/70 bg-red-950/30 text-white placeholder:text-red-200/70 focus:border-coin-400 focus:ring-coin-400/40'
                }`}
              />
              <span
                className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded border px-1 text-[10px] dark:border-gray-700 dark:text-gray-400 ${
                  isLightWorkspace
                    ? 'border-gray-300 text-gray-400 dark:border-gray-700'
                    : 'border-red-700/80 text-red-200/80'
                }`}
              >
                /
              </span>
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {visibleNavSections.map((section) => (
            <NavSection
              key={section.title}
              title={section.title}
              items={section.items}
              isCurrent={isCurrent}
              collapsible={section.collapsible && !navigationSearch.trim()}
              variant={
                isHrWorkspace
                  ? 'hr'
                  : isFinanceWorkspace
                    ? 'finance'
                    : isControlRoomWorkspace
                      ? 'control-room'
                      : isTrainingWorkspace
                        ? 'training'
                        : isAssetsWorkspace
                          ? 'assets'
                        : isAdminWorkspace
                          ? 'admin'
                          : 'default'
              }
            />
          ))}
          {isAdminWorkspace && navigationSearch.trim() && visibleNavSections.length === 0 && (
            <p
              className={`px-3 py-4 text-sm ${
                isLightWorkspace ? 'text-gray-500 dark:text-gray-400' : 'text-red-200/80 dark:text-gray-400'
              }`}
            >
              No pages match "{navigationSearch.trim()}".
            </p>
          )}

          {attendanceSummary && attendanceSummary.length > 0 && (
            <div
              className={`border-t pt-3 dark:border-gray-700/40 ${
                isLightWorkspace ? 'border-gray-200' : 'border-red-700/40'
              }`}
            >
              <p
                className={`mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider ${
                  isLightWorkspace ? 'text-gray-400 dark:text-gray-500' : 'text-red-300 dark:text-gray-500'
                }`}
              >
                Today's Attendance
              </p>
              <div className="grid grid-cols-3 gap-1.5 px-1">
                {attendanceSummary.map((item) => (
                  <div
                    key={item.label}
                    className={`flex flex-col items-center justify-center rounded-lg px-1 py-2 ${
                      isLightWorkspace ? 'bg-gray-100 dark:bg-gray-800/60' : 'bg-red-800/40 dark:bg-gray-800/60'
                    }`}
                  >
                    <IconMapper name={item.icon} size={16} className={item.color} />
                    <span
                      className={`mt-0.5 text-sm font-bold ${
                        isLightWorkspace ? 'text-gray-900 dark:text-white' : 'text-white'
                      }`}
                    >
                      <AnimatedCounter value={item.value} duration={600} />
                    </span>
                    <span
                      className={`max-w-full truncate text-center text-[10px] leading-tight ${
                        isLightWorkspace ? 'text-gray-500 dark:text-gray-400' : 'text-red-300/80 dark:text-gray-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        <UserSection
          user={user}
          roleDisplay={roleDisplay}
          profileRoute={profileRoute}
          showSuperAdmin={isSuperAdmin}
          superAdminRoute="superadmin.dashboard"
          variant={
            isAdminWorkspace
              ? 'admin'
              : isHrWorkspace
                ? 'hr'
                : isTrainingWorkspace
                  ? 'training'
                  : isAssetsWorkspace
                    ? 'assets'
                  : isFinanceWorkspace
                    ? 'finance'
                    : isControlRoomWorkspace
                      ? 'control-room'
                      : 'default'
          }
        />
      </motion.aside>

      {/* Main Content */}
      <div className="md:pl-64">
        <ShellHeader
          title={title}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(true)}
          extraActions={headerExtra || defaultExtra}
          variant={
            isAdminWorkspace
              ? 'admin'
              : isHrWorkspace
                ? 'hr'
                : isFinanceWorkspace
                  ? 'finance'
                  : isControlRoomWorkspace
                    ? 'control-room'
                    : isTrainingWorkspace
                      ? 'training'
                      : isAssetsWorkspace
                        ? 'assets'
                    : 'default'
          }
        />

        {/* Page Content */}
        <main className="flex-1">
          <div className="py-4 sm:py-6">
            <div className="max-w-7xl mx-auto px-2 sm:px-4 md:px-8 text-gray-900 dark:text-gray-100">
              <div className={`grid gap-4 ${tasksOpen && showTasks ? 'grid-cols-1 xl:grid-cols-4' : 'grid-cols-1'}`}>
                <div className={tasksOpen && showTasks ? 'xl:col-span-3' : ''}>{children}</div>
                {showTasks && (
                  <ShellTasksPanel
                    tasksOpen={tasksOpen}
                    weeklyTasks={weeklyTasks}
                    isExecutiveAssistant={isExecutiveAssistant}
                    showModule={true}
                    isMobile={isMobile}
                    onClose={() => setTasksOpen(false)}
                  />
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Scanner Modal */}
        {showScanner && <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />}

        <AIAssistant context={resolvedAiContext} />
      </div>
    </div>
  );
}
