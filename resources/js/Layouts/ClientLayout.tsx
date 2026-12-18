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

interface MobileNavItem {
  name: string;
  icon: string;
  href?: string;
  routeName?: string;
}

// ---------------------------------------------------------------------------
// Client Portal navigation - the desktop sidebar and mobile bottom tabs share
// the same route definitions.
//
// The contract is deliberately not a destination here. A client has exactly
// one agreement, and the dashboard ribbon already carries it: status, the
// review-and-sign prompt and the signed copy. The ribbon opens the contract in
// the in-app viewer instead of navigating away, so a nav entry would only be a
// second, slower route to the same single document.
//
// The full "My Contract" page still exists and is still the place to go for
// the whole record - every fact, the download, and the sign action. It lives
// under Account because it is a once-in-a-while destination, not a primary
// workspace section.
// ---------------------------------------------------------------------------
const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', routeName: 'client.dashboard', icon: 'LayoutDashboard' },
  { name: 'My Sites', routeName: 'client.sites', icon: 'Building' },
  { name: 'Reports', routeName: 'client.reports', icon: 'FileText' },
  { name: 'My Guards', routeName: 'client.guards', icon: 'ShieldCheck' },
  { name: 'Invoices', routeName: 'client.invoices', icon: 'Receipt' },
  { name: 'Support', routeName: 'client.support', icon: 'Headphones' },
];

const MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { name: 'Home', routeName: 'client.dashboard', icon: 'Home' },
  { name: 'Payments', routeName: 'client.invoices', icon: 'CreditCard' },
  { name: 'Reports', routeName: 'client.reports', icon: 'FileText' },
  { name: 'Contacts', routeName: 'client.contacts', icon: 'Phone' },
];

const MORE_GROUPS: { title: string; items: MobileNavItem[] }[] = [
  {
    title: 'Services',
    items: [
      { name: 'Our Services', routeName: 'client.services', icon: 'ShieldCheck' },
      { name: 'My Sites', routeName: 'client.sites', icon: 'Building' },
      { name: 'My Guards', routeName: 'client.guards', icon: 'ShieldCheck' },
      { name: 'My Contract', href: safeRoute('client.contracts.index'), icon: 'FileCheck' },
    ],
  },
  {
    title: 'Help',
    items: [{ name: 'Support', routeName: 'client.support', icon: 'Headphones' }],
  },
  {
    title: 'Account & preferences',
    items: [
      { name: 'Profile', routeName: 'client.profile', icon: 'User' },
      { name: 'Settings', routeName: 'client.settings', icon: 'Settings' },
    ],
  },
];
const MORE_ITEMS = MORE_GROUPS.flatMap((group) => group.items);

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
// ClientLayout provides a persistent desktop workspace sidebar and a compact
// mobile shell with bottom navigation.
// ---------------------------------------------------------------------------
export default function ClientLayout({ title, user: propUser, children }: ClientLayoutProps) {
  const { theme, toggle } = useTheme();
  const page = usePage<PageProps>();
  const user = propUser || page.props.auth.user;
  const appName = page.props.appName ?? 'CoinSec';

  const [isDesktopViewport, setIsDesktopViewport] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const roles = extractRoles(user);
  useRealtimeNotifications({ userId: user?.id, userRoles: roles });

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const updateViewport = () => setIsDesktopViewport(desktopQuery.matches);
    updateViewport();
    desktopQuery.addEventListener('change', updateViewport);

    return () => desktopQuery.removeEventListener('change', updateViewport);
  }, []);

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
      return window.location.pathname === hrefPath || window.location.pathname.startsWith(`${hrefPath}/`);
    } catch {
      return false;
    }
  };

  const profileHref = safeRoute('client.profile');
  const initials = getInitials(user?.name);
  const isDashboard = title.toLocaleLowerCase() === 'dashboard';
  const mobileTitle =
    title === 'Dashboard'
      ? 'My dashboard'
      : title === 'Invoices'
        ? 'Payments'
        : title === 'Reports'
          ? 'Reports & complaints'
          : title === 'My Sites'
            ? 'My sites'
            : title === 'My Guards'
              ? 'My guards'
              : title === 'Contacts'
                ? 'Important contacts'
                : title === 'Contact details'
                  ? 'Contact details'
                  : title === 'Our Services'
                    ? 'Our services'
                    : title === 'My Contract'
                      ? 'Your contract'
                      : title;
  const backHref = window.location.pathname.startsWith('/client/support/')
    ? safeRoute('client.support')
    : window.location.pathname.startsWith('/client/contacts/')
      ? safeRoute('client.contacts')
      : safeRoute('client.dashboard');
  const moreIsActive = MORE_ITEMS.some((item) =>
    item.routeName ? isActive(safeRoute(item.routeName)) : item.href ? isActive(item.href) : false,
  );
  return (
    <div className="client-workspace min-h-screen overflow-x-hidden bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-950 dark:to-red-950/20">
      <Head title={title} />

      {/* ── Desktop workspace sidebar ──────────────────────────────────── */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-gray-200 bg-white text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 lg:flex">
        <Link
          href={safeRoute('client.dashboard')}
          className="flex h-[76px] shrink-0 items-center gap-3 border-b border-gray-100 px-6 dark:border-gray-800"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-700 via-red-900 to-red-950 text-amber-200 shadow-lg shadow-red-950/20 ring-1 ring-red-950/10">
            <IconMapper name="Building2" size={20} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-wide text-gray-950 dark:text-white">
              {appName}
            </span>
            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-gray-500 dark:text-gray-400">
              Client workspace
            </span>
          </span>
        </Link>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6" aria-label="Client workspace navigation">
          <section>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">
              Workspace
            </p>
            <div className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const href = safeRoute(item.routeName);
                const active = isActive(href);
                return (
                  <Link
                    key={item.routeName}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-rose-50 to-white text-red-950 shadow-sm ring-1 ring-inset ring-rose-100 dark:from-red-950/50 dark:to-gray-900 dark:text-red-100 dark:ring-red-900/60'
                        : 'text-gray-600 hover:bg-rose-50/70 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <IconMapper
                      name={item.icon}
                      size={18}
                      className={
                        active
                          ? 'text-red-800 dark:text-red-200'
                          : 'text-gray-400 group-hover:text-red-800 dark:group-hover:text-red-200'
                      }
                    />
                    {item.name}
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-red-800 dark:bg-red-300" />}
                  </Link>
                );
              })}
            </div>
          </section>

          <section>
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400 dark:text-gray-500">
              Account
            </p>
            <div className="space-y-1">
              {[
                { name: 'Important contacts', href: safeRoute('client.contacts'), icon: 'Phone' },
                { name: 'Our Services', href: safeRoute('client.services'), icon: 'ShieldCheck' },
                { name: 'My Contract', href: safeRoute('client.contracts.index'), icon: 'FileCheck' },
                { name: 'Profile', href: safeRoute('client.profile'), icon: 'User' },
                { name: 'Settings', href: safeRoute('client.settings'), icon: 'Settings' },
              ].map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition-all ${
                      active
                        ? 'bg-gradient-to-r from-rose-50 to-white text-red-950 shadow-sm ring-1 ring-inset ring-rose-100 dark:from-red-950/50 dark:to-gray-900 dark:text-red-100 dark:ring-red-900/60'
                        : 'text-gray-600 hover:bg-rose-50/70 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-900 dark:hover:text-white'
                    }`}
                  >
                    <IconMapper
                      name={item.icon}
                      size={18}
                      className={
                        active
                          ? 'text-red-800 dark:text-red-200'
                          : 'text-gray-400 group-hover:text-red-800 dark:group-hover:text-red-200'
                      }
                    />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </section>
        </nav>

        <div className="shrink-0 border-t border-gray-100 p-3 dark:border-gray-800">
          <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-950 text-xs font-bold text-white">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-gray-900 dark:text-white">{user?.name}</span>
              <span className="mt-0.5 block truncate text-[11px] text-gray-500 dark:text-gray-400">{user?.email}</span>
            </span>
          </div>
          <Link
            href={safeRoute('logout')}
            method="post"
            as="button"
            className="mt-2 flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-xs font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-800 dark:text-gray-400 dark:hover:bg-red-950/30 dark:hover:text-red-200"
          >
            <IconMapper name="LogOut" size={16} />
            Sign out
          </Link>
        </div>
      </aside>

      {/* ── Desktop utility bar ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 hidden h-[76px] items-center justify-between border-b border-gray-200 bg-white/95 px-8 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95 lg:ml-64 lg:flex">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="font-medium text-gray-400 dark:text-gray-500">Client Portal</span>
          <IconMapper name="ChevronRight" size={15} className="text-gray-300 dark:text-gray-700" />
          <span className="truncate font-semibold text-gray-900 dark:text-white">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="mr-1 hidden text-xs text-gray-500 xl:block dark:text-gray-400">
            Welcome, {user?.name?.split(/\s+/)[0]}
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
            {isDesktopViewport && <NotificationBell />}
          </div>
          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <IconMapper name={theme === 'dark' ? 'Sun' : 'Moon'} size={18} />
          </button>
          <Link
            href={profileHref}
            aria-label="Open profile"
            className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-red-950 text-xs font-bold text-white ring-2 ring-red-100 transition hover:ring-red-200 dark:ring-red-950"
          >
            {initials}
          </Link>
        </div>
      </header>

      {/* ── Mobile/tablet top bar ──────────────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-red-950 via-red-900 to-rose-900 pt-[env(safe-area-inset-top)] text-white shadow-lg shadow-red-950/25 dark:from-gray-950 dark:via-gray-950 dark:to-red-950 dark:shadow-black/40 lg:hidden">
        <div className="mx-auto max-w-7xl px-2 sm:px-4 md:px-8">
          <div className="flex h-[72px] items-center justify-between gap-2 px-2 sm:h-16 sm:px-0 sm:gap-4">
            {/* Mobile brand follows the compact Coin portal header; desktop keeps the full brand lockup. */}
            <div className="flex items-center gap-1 sm:gap-3 min-w-0">
              {!isDashboard && (
                <Link
                  href={backHref}
                  aria-label="Back to dashboard"
                  className="mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-white hover:bg-white/10 lg:hidden"
                >
                  <IconMapper name="ArrowLeft" size={20} />
                </Link>
              )}
              <Link href={safeRoute('client.dashboard')} className="flex min-w-0 items-center gap-2 sm:gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 font-display text-lg font-bold text-red-950 sm:h-8 sm:w-8 sm:rounded-lg sm:bg-white/10 sm:text-white">
                  <span className="sm:hidden">C</span>
                  <IconMapper name="Building2" size={18} className="hidden sm:block" />
                </span>
                <span className="min-w-0 truncate">
                  <span className="block truncate text-xs font-semibold uppercase leading-tight tracking-[0.08em] text-amber-300 sm:text-sm sm:normal-case sm:tracking-normal sm:text-white">
                    <span className="sm:hidden">COIN SECURITY SERVICES</span>
                    <span className="hidden sm:inline">{appName}</span>
                  </span>
                  <span className="block truncate font-display text-xl font-bold leading-tight sm:font-sans sm:text-[10px] sm:font-medium sm:uppercase sm:tracking-wider sm:text-red-300">
                    <span className="sm:hidden">{mobileNavOpen ? 'More' : mobileTitle}</span>
                    <span className="hidden sm:inline">Client Portal</span>
                  </span>
                </span>
              </Link>
            </div>

            {/* Right actions */}
            <div className="flex items-center justify-end gap-1 sm:gap-2">
              {!isDesktopViewport && <NotificationBell />}
              <button
                type="button"
                onClick={toggle}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-red-100 hover:bg-red-800 hover:text-white transition-colors hidden sm:inline-flex touch-target-min"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <IconMapper name={theme === 'dark' ? 'Sun' : 'Moon'} size={18} />
              </button>

              {/* User menu */}
              <div className="relative hidden sm:block" ref={userMenuRef}>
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
                      href={safeRoute('client.contacts')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="Phone" size={16} className="text-gray-500 dark:text-gray-400" />
                      Contacts
                    </Link>
                    <Link
                      href={safeRoute('client.services')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="ShieldCheck" size={16} className="text-gray-500 dark:text-gray-400" />
                      Our Services
                    </Link>
                    <Link
                      href={safeRoute('client.contracts.index')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="FileCheck" size={16} className="text-gray-500 dark:text-gray-400" />
                      My Contract
                    </Link>
                    <Link
                      href={safeRoute('client.settings')}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <IconMapper name="Settings" size={16} className="text-gray-500 dark:text-gray-400" />
                      Settings
                    </Link>
                    <div className="border-t border-gray-100 dark:border-gray-800 mt-1 pt-1">
                      <Link
                        href={safeRoute('logout')}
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

        {/* ── Desktop nav panel replaced by bottom tabs on mobile ──────── */}
      </header>

      {/* ── Page content ───────────────────────────────────────────────── */}
      <main className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:ml-64 lg:pb-0">
        {mobileNavOpen ? (
          <div
            className="fixed inset-0 z-40 flex flex-col bg-gray-100 pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-gray-900 dark:bg-gray-900 dark:text-gray-100 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
          >
            <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-white/10 bg-gradient-to-r from-red-950 via-red-900 to-rose-900 px-4 text-white dark:from-gray-950 dark:via-gray-950 dark:to-red-950">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 font-display text-lg font-bold text-red-950 shadow-sm">
                C
              </span>
              <h1 className="min-w-0 flex-1 truncate font-display text-xl font-bold">More</h1>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close more navigation"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25"
              >
                <IconMapper name="X" size={20} />
              </button>
            </div>
            <nav
              className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 overflow-y-auto p-4"
              aria-label="More navigation"
            >
              {MORE_GROUPS.map((group) => (
                <section key={group.title} className="space-y-2">
                  <h2 className="px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                    {group.title}
                  </h2>
                  <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                    {group.items.map((item) => {
                      const href = item.href ?? safeRoute(item.routeName!);
                      return (
                        <Link
                          key={item.name}
                          href={href}
                          onClick={() => setMobileNavOpen(false)}
                          className={`flex min-h-14 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 text-sm font-semibold transition-colors last:border-b-0 dark:border-gray-800 ${
                            isActive(href)
                              ? 'bg-rose-50 text-red-950 dark:bg-red-950/30 dark:text-red-100'
                              : 'text-gray-800 hover:bg-gray-50 dark:text-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <IconMapper name={item.icon} size={19} />
                            {item.name}
                          </span>
                          <IconMapper name="ChevronRight" size={18} className="text-gray-500" />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
              <section className="space-y-2">
                <h2 className="px-1 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                  Preferences
                </h2>
                <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={toggle}
                    className="flex min-h-14 w-full items-center gap-3 border-b border-gray-100 px-4 text-left text-sm font-semibold text-gray-800 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:text-white dark:hover:bg-gray-800"
                  >
                    <IconMapper name={theme === 'dark' ? 'Sun' : 'Moon'} size={18} />
                    {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                  </button>
                  <Link
                    href={safeRoute('logout')}
                    method="post"
                    as="button"
                    className="flex min-h-14 w-full items-center gap-3 px-4 text-left text-sm font-semibold text-red-700 transition-colors hover:bg-rose-50 dark:text-red-300 dark:hover:bg-red-950/30"
                  >
                    <IconMapper name="LogOut" size={18} />
                    Log out
                  </Link>
                </div>
              </section>
            </nav>
          </div>
        ) : (
          children
        )}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-200/80 bg-white/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-gray-500 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-gray-800 dark:bg-gray-950/95 lg:hidden"
        aria-label="Client portal main navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 pt-1.5">
          {MOBILE_NAV_ITEMS.map((item) => {
            const href = item.href ?? safeRoute(item.routeName!);
            const active = item.routeName ? isActive(safeRoute(item.routeName)) : false;
            return (
              <Link
                key={item.name}
                href={href}
                onClick={() => setMobileNavOpen(false)}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition-colors ${
                  active
                    ? 'bg-rose-50 text-red-900 dark:bg-red-950/50 dark:text-red-300'
                    : 'text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-900'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <IconMapper name={item.icon} size={20} />
                {item.name}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileNavOpen((open) => !open)}
            aria-expanded={mobileNavOpen}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition-colors ${
              mobileNavOpen || moreIsActive
                ? 'bg-rose-50 text-red-900 dark:bg-red-950/50 dark:text-red-300'
                : 'text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-900'
            }`}
          >
            <IconMapper name={mobileNavOpen ? 'X' : 'Grid2X2'} size={20} />
            More
          </button>
        </div>
      </nav>
    </div>
  );
}
