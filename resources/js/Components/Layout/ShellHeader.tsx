import React from 'react';
import IconMapper from '@/Components/IconMapper';
import NotificationBell from '@/Components/Common/NotificationBell';
import QuickStats from '@/Components/Layout/QuickStats';
import { useTheme } from '@/Providers/ThemeProvider';
import { Link } from '@inertiajs/react';

interface ShellHeaderProps {
  title: string;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  /** Rendered after the Tasks button, before theme toggle */
  extraActions?: React.ReactNode;
  /** Show super admin link */
  superAdminLink?: React.ReactNode;
  variant?: 'default' | 'admin' | 'control-room' | 'finance' | 'hr';
}

export default function ShellHeader({
  title,
  sidebarOpen,
  onToggleSidebar,
  extraActions,
  superAdminLink,
  variant = 'default',
}: ShellHeaderProps) {
  const { theme, toggle } = useTheme();
  const isLightVariant = variant !== 'default';
  const isHrVariant = variant === 'hr';
  const isAdminVariant = variant === 'admin';

  return (
    <div
      className={`sticky top-0 z-30 border-b bg-white/95 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-950/80 ${
        isLightVariant ? 'border-gray-200' : 'border-red-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-2 sm:px-4 md:px-8 py-2 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg focus:outline-none focus:ring-2 focus:ring-inset md:hidden touch-target-min ${
                isLightVariant
                  ? `text-gray-600 hover:bg-gray-100 ${isHrVariant ? 'hover:text-amber-800 focus:ring-amber-600' : 'hover:text-red-900 focus:ring-red-700'} dark:text-gray-300 dark:hover:bg-gray-800`
                  : 'text-red-700 hover:bg-red-100 hover:text-red-900 focus:ring-red-600'
              }`}
              onClick={onToggleSidebar}
            >
              <span className="sr-only">Open sidebar</span>
              <IconMapper name="Menu" size={24} />
            </button>
            <h1
              className={`truncate text-lg font-semibold sm:text-xl ${
                isLightVariant ? 'text-gray-950 dark:text-white' : 'text-red-900 dark:text-gray-100'
              }`}
            >
              {title}
            </h1>
          </div>
          <div className="flex items-center justify-end gap-1 sm:gap-3">
            <QuickStats />
            <NotificationBell />
            {extraActions}
            {superAdminLink}
            <button
              onClick={toggle}
              className={`rounded-lg px-2 py-1.5 text-xs transition-colors sm:px-3 sm:text-sm touch-target-min ${
                isLightVariant
                  ? `bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 ${isHrVariant ? 'focus-visible:ring-2 focus-visible:ring-amber-500' : isAdminVariant ? 'focus-visible:ring-2 focus-visible:ring-red-700' : ''}`
                  : 'bg-red-100 text-red-800 hover:bg-red-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              <span className="hidden sm:inline">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              <span className="sm:hidden">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
