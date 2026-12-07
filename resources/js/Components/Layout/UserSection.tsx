import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { safeRoute } from '@/utils/route';

interface UserSectionProps {
  user?: { name?: string; id?: number | string } | null;
  roleDisplay: string;
  profileRoute: string;
  showSuperAdmin?: boolean;
  superAdminRoute?: string;
  getInitials?: (name: string) => string;
  variant?: 'default' | 'admin' | 'control-room' | 'finance' | 'hr' | 'training' | 'assets';
}

export default function UserSection({
  user,
  roleDisplay,
  profileRoute,
  showSuperAdmin = false,
  superAdminRoute,
  getInitials,
  variant = 'default',
}: UserSectionProps) {
  const defaultGetInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const initialsFn = getInitials || defaultGetInitials;
  const initials = user?.name ? initialsFn(user.name) : user?.name?.charAt(0) || 'U';
  const isLightVariant = variant !== 'default';
  const isHrVariant = variant === 'hr';
  const isTrainingVariant = variant === 'training';
  const isAssetsVariant = variant === 'assets';

  return (
    <div
      className={`flex-shrink-0 border-t p-4 ${
        isLightVariant
          ? 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950'
          : 'border-red-800 bg-red-900 dark:border-gray-800 dark:bg-gray-950'
      }`}
    >
      <div className="flex items-center gap-3 mb-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold ${
            isLightVariant
              ? isHrVariant
                ? 'border-amber-100 bg-amber-50 text-amber-950 dark:border-gray-700 dark:bg-gray-800 dark:text-white'
                : isTrainingVariant
                  ? 'border-emerald-100 bg-emerald-50 text-emerald-950 dark:border-gray-700 dark:bg-gray-800 dark:text-white'
                  : isAssetsVariant
                    ? 'border-coin-100 bg-coin-50 text-coin-950 dark:border-gray-700 dark:bg-gray-800 dark:text-white'
                  : 'border-red-100 bg-red-50 text-red-950 dark:border-gray-700 dark:bg-gray-800 dark:text-white'
              : 'border-red-700 bg-red-800 text-white dark:border-gray-700 dark:bg-gray-800'
          }`}
        >
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p
            className={`truncate text-sm font-semibold ${
              isLightVariant ? 'text-gray-900 dark:text-white' : 'text-white'
            }`}
          >
            {user?.name}
          </p>
          <span
            className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
              isLightVariant
                ? isHrVariant
                  ? 'border-amber-100 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
                  : isTrainingVariant
                    ? 'border-emerald-100 bg-emerald-50 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : isAssetsVariant
                      ? 'border-coin-100 bg-coin-50 text-coin-900 dark:border-coin-900/50 dark:bg-coin-950/40 dark:text-coin-200'
                    : 'border-red-100 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200'
                : 'border-red-500/30 bg-red-500/20 text-red-200'
            }`}
          >
            {roleDisplay}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Link
          href={safeRoute(profileRoute)}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
            isLightVariant
              ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
              : 'bg-gray-800 text-white hover:bg-gray-700'
          }`}
        >
          <IconMapper name="User" size={14} />
          Profile
        </Link>
        {showSuperAdmin && superAdminRoute && (
          <Link
            href={safeRoute(superAdminRoute)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-500 transition-colors"
          >
            <IconMapper name="Shield" size={14} />
            SA
          </Link>
        )}
        <Link
          href={safeRoute('logout')}
          method="post"
          as="button"
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-white transition-colors ${
            isLightVariant ? 'bg-red-800 hover:bg-red-700' : 'bg-red-700 hover:bg-red-600'
          }`}
        >
          <IconMapper name="LogOut" size={14} />
          Logout
        </Link>
      </div>
    </div>
  );
}
