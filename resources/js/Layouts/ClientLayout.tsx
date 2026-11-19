import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import NotificationBell from '@/Components/Common/NotificationBell';
import { useTheme } from '@/Providers/ThemeProvider';
import { useRealtimeNotifications } from '@/Hooks/useRealtimeNotifications';
import { safeRoute } from '@/utils/route';
import { User, PageProps } from '@/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface ClientLayoutProps {
  title: string;
  user?: User;
  children: React.ReactNode;
}

interface NavItem {
  name: string;
  routeName: string;
  icon: string;
}

// ---------------------------------------------------------------------------
// Client Portal navigation - single source of truth for the top bar.
//
// The contract is deliberately not a destination here. A client has exactly
// one agreement, and the dashboard ribbon already carries it: status, the
// review-and-sign prompt and the signed copy. The ribbon opens the contract in
// the in-app viewer instead of navigating away, so a nav entry would only be a
// second, slower route to the same single document.
//
// The full "My Contract" page still exists and is still the place to go for
// the whole record - every fact, the download, and the sign action. It is
// reached from the account menu rather than the top bar, because it is a
// once-in-a-while destination, not a section of the portal.
// ---------------------------------------------------------------------------
const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', routeName: 'client.dashboard', icon: 'LayoutDashboard' },
  { name: 'My Sites', routeName: 'client.sites', icon: 'Building' },
  { name: 'Reports', routeName: 'client.reports', icon: 'FileText' },
  { name: 'My Guards', routeName: 'client.guards', icon: 'ShieldCheck' },
  { name: 'Invoices', routeName: 'client.invoices', icon: 'Receipt' },
  { name: 'Support', routeName: 'client.support', icon: 'Headphones' },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function extractRoles(user: User | undefined): string[] {
  const rawRoles = user?.roles ?? [];
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles
    .map((r: unknown) => (typeof r === 'string' ? r : ((r as { name?: string })?.name ?? '')))
    .filter(Boolean);
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

// ---------------------------------------------------------------------------
// ClientLayout — sidebar-free shell for the Client Portal.
// Top bar contains the primary navigation so every page stays one click away,
// and the dashboard acts as the hub for page shortcuts.
// ---------------------------------------------------------------------------
export default function ClientLayout({ title, user: propUser, children }: ClientLayoutProps) {
  const { theme, toggle } = useTheme();
  const page = usePage<PageProps>();
  const user = propUser || page.props.auth.user;
  const appName = page.props.appName ?? 'CoinSec';

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const roles = extractRoles(user);
  useRealtimeNotifications({ userId: user?.id, userRoles: roles });

  // Close dropdowns on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, []);

  // Close the mobile nav whenever the route changes
  useEffect(() => {
    setMobileNavOpen(false);
    setUserMenuOpen(false);
  }, [page.url]);

  const isActive = (href: string): boolean => {
    try {
      const hrefPath = new URL(href, window.location.origin).pathname;
      return window.location.pathname === hrefPath;
    } catch {
      return false;
    }
  };

  const profileHref = route('client.profile');
  const initials = getInitials(user?.name);

  return (
    <div className="min-h-screen bg-red-50 dark:bg-gray-900 overflow-x-hidden">
      <Head title={title} />

      {/* ── Top Bar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-red-900 dark:bg-gray-950 text-white shadow-lg shadow-red-950/20 dark:shadow-black/40">
        <div className="mx-auto max-w-7xl px-2 sm:px-4 md:px-8">
          <div className="flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4">
            {/* Brand + mobile toggle */}
            <div className="flex items-center gap-1 sm:gap-3 min-w-0">
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-red-100 hover:bg-red-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-red-400 lg:hidden touch-target-min"
                onClick={() => setMobileNavOpen((open) => !open)}
                aria-label="Open navigation"
              >
                <IconMapper name={mobileNavOpen ? 'X' : 'Menu'} size={24} />
              </button>

              <Link href={route('client.dashboard')} className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <IconMapper name="Building2" size={18} />
                </span>
                <span className="truncate">
                  <span className="block text-sm font-bold leading-tight">{appName}</span>
                  <span className="block text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-red-300 leading-tight">
                    Client Portal
                  </span>
                </span>
              </Link>
            </div>

            {/* Desktop nav */}
            <nav
              className="hidden lg:flex items-center gap-0.5 flex-1 justify-center px-2"
              aria-label="Client portal navigation"
            >
              {NAV_ITEMS.map((item) => {
                const href = route(item.routeName);
                const active = isActive(href);
                return (
                  <Link
                    key={item.routeName}
                    href={href}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                      active ? 'bg-white text-red-900 shadow-sm' : 'text-red-100 hover:bg-red-800 hover:text-white'
                    }`}
                  >
                    <IconMapper name={item.icon} size={16} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Right actions */}
            <div className="flex items-center justify-end gap-1 sm:gap-2">
              <NotificationBell />
              <button
                type="button"
                onClick={toggle}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-red-100 hover:bg-red-800 hover:text-white transition-colors hidden sm:inline-flex touch-target-min"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <IconMapper name={theme === 'dark' ? 'Sun' : 'Moon'} size={18} />
              </button>

              {/* User menu */}
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-full p-1 hover:bg-red-800 transition-colors touch-target-min"
                  aria-label="Account menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 border border-white/20 text-xs font-bold">
                    {initials}
                  </span>
                  <span className="hidden md:block max-w-[9rem] truncate text-sm font-medium text-left">
                    {user?.name}
                  </span>
                  <IconMapper name="ChevronDown" size={14} className="hidden md:block text-red-300" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-2xl ring-1 ring-black/10 dark:ring-white/10 py-1.5 z-50">
                    <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-800">
                      <p className="text-sm font-semibold truncate">{user?.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
                    </div>
                    <Link
                      href={profileHref}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="User" size={16} className="text-gray-500 dark:text-gray-400" />
                      Profile
                    </Link>
                    <Link
                      href={safeRoute('client.contracts.index')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="FileCheck" size={16} className="text-gray-500 dark:text-gray-400" />
                      My Contract
                    </Link>
                    <Link
                      href={route('client.settings')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="Settings" size={16} className="text-gray-500 dark:text-gray-400" />
                      Settings
                    </Link>
                    <div className="border-t border-gray-100 dark:border-gray-800 mt-1 pt-1">
                      <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        <IconMapper name="LogOut" size={16} />
                        Log out
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Mobile nav panel ─────────────────────────────────────────── */}
        {mobileNavOpen && (
          <nav
            className="lg:hidden border-t border-red-800/60 dark:border-gray-800 bg-red-900 dark:bg-gray-950"
            aria-label="Mobile client portal navigation"
          >
            <div className="mx-auto max-w-7xl px-4 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const href = route(item.routeName);
                const active = isActive(href);
                return (
                  <Link
                    key={item.routeName}
                    href={href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active ? 'bg-white text-red-900' : 'text-red-100 hover:bg-red-800 hover:text-white'
                    }`}
                  >
                    <IconMapper name={item.icon} size={18} />
                    {item.name}
                  </Link>
                );
              })}
              <div className="pt-2 mt-2 border-t border-red-800/60 dark:border-gray-800 flex gap-2">
                <Link
                  href={profileHref}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium bg-red-800/60 hover:bg-red-800 text-white transition-colors"
                >
                  <IconMapper name="User" size={16} />
                  Profile
                </Link>
                <Link
                  href={route('client.settings')}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium bg-red-800/60 hover:bg-red-800 text-white transition-colors"
                >
                  <IconMapper name="Settings" size={16} />
                  Settings
                </Link>
                <Link
                  href={route('logout')}
                  method="post"
                  as="button"
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium bg-red-700 hover:bg-red-600 text-white transition-colors"
                >
                  <IconMapper name="LogOut" size={16} />
                  Logout
                </Link>
              </div>
            </div>
          </nav>
        )}
      </header>

      {/* ── Page content ───────────────────────────────────────────────── */}
      <main>{children}</main>
    </div>
  );
}
