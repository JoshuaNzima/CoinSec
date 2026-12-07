import React from 'react';
import IconMapper from '@/Components/IconMapper';
import NotificationBell from '@/Components/Common/NotificationBell';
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
  variant?: 'default' | 'admin' | 'control-room' | 'finance' | 'hr' | 'training' | 'assets';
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
  const isTrainingVariant = variant === 'training';
  const isAssetsVariant = variant === 'assets';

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
                  ? `text-gray-600 hover:bg-gray-100 ${isHrVariant ? 'hover:text-amber-800 focus:ring-amber-600' : isTrainingVariant ? 'hover:text-emerald-800 focus:ring-emerald-600' : isAssetsVariant ? 'hover:text-coin-800 focus:ring-coin-600' : 'hover:text-red-900 focus:ring-red-700'} dark:text-gray-300 dark:hover:bg-gray-800`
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
          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
            <NotificationBell />
            {extraActions}
            {superAdminLink}
            <button
              onClick={toggle}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800 ${
                isLightVariant
                  ? 'text-gray-700 dark:text-gray-100'
                  : 'text-red-800 dark:text-gray-100'
              }`}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <IconMapper name={theme === 'dark' ? 'Sun' : 'Moon'} size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
