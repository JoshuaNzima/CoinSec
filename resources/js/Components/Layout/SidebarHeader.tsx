import React from 'react';
import IconMapper from '@/Components/IconMapper';

interface SidebarHeaderProps {
  title: string;
  appName: string;
  iconName?: string;
  variant?: 'default' | 'admin' | 'control-room' | 'finance' | 'hr' | 'training' | 'assets';
}

export default function SidebarHeader({
  title,
  appName,
  iconName = 'layout-dashboard',
  variant = 'default',
}: SidebarHeaderProps) {
  const isLightVariant = variant !== 'default';

  return (
    <div
      className={`flex flex-shrink-0 items-center border-b px-4 py-5 ${
        isLightVariant ? 'border-gray-200 dark:border-gray-800' : 'border-red-800 dark:border-gray-800'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            isLightVariant
              ? variant === 'finance' || variant === 'assets'
                ? 'bg-coin-700 text-white'
                : variant === 'hr'
                  ? 'bg-amber-500 text-amber-950'
                  : variant === 'training'
                    ? 'bg-coin-700 text-white'
                    : variant === 'admin'
                      ? 'bg-red-800 text-white'
                      : 'bg-red-950 text-amber-300'
              : 'bg-gradient-to-br from-red-500 to-red-700'
          }`}
        >
          <IconMapper name={iconName} className="h-5 w-5 text-current" />
        </div>
        <div>
          <h1
            className={`text-lg font-bold tracking-tight ${
              isLightVariant ? 'text-gray-950 dark:text-white' : 'text-white'
            }`}
          >
            {title}
          </h1>
          <p
            className={`text-xs ${
              isLightVariant ? 'text-gray-500 dark:text-gray-400' : 'text-red-200 dark:text-gray-400'
            }`}
          >
            {appName}
          </p>
        </div>
      </div>
    </div>
  );
}
