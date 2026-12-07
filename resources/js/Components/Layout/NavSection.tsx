import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface NavSectionProps {
  title: string;
  items: NavItem[];
  isCurrent: (href: string) => boolean;
  collapsible?: boolean;
  variant?: 'default' | 'admin' | 'control-room' | 'finance' | 'hr' | 'training' | 'assets';
}

export default function NavSection({
  title,
  items,
  isCurrent,
  collapsible = false,
  variant = 'default',
}: NavSectionProps) {
  const hasCurrentItem = items.some((item) => isCurrent(item.href));
  const [expanded, setExpanded] = React.useState(false);
  const isAdminVariant = variant === 'admin';
  const isControlRoomVariant = variant === 'control-room';
  const isFinanceVariant = variant === 'finance';
  const isHrVariant = variant === 'hr';
  const isTrainingVariant = variant === 'training';
  const isAssetsVariant = variant === 'assets';
  const isLightVariant =
    isAdminVariant || isControlRoomVariant || isFinanceVariant || isHrVariant || isTrainingVariant || isAssetsVariant;
  const sectionHeadingClass = isLightVariant ? 'text-gray-400 dark:text-gray-500' : 'text-red-200 dark:text-gray-400';
  const collapseButtonClass = isLightVariant
    ? 'text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
    : 'text-red-200 hover:bg-red-800/70 dark:text-gray-400 dark:hover:bg-gray-800';

  React.useEffect(() => {
    if (hasCurrentItem) {
      setExpanded(true);
    }
  }, [hasCurrentItem]);

  return (
    <div className="space-y-1">
      {collapsible ? (
        <button
          type="button"
          onClick={() => setExpanded((previous) => !previous)}
          aria-expanded={expanded}
          className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-wider ${collapseButtonClass}`}
        >
          <span>{title}</span>
          <IconMapper name={expanded ? 'ChevronDown' : 'ChevronRight'} size={16} />
        </button>
      ) : (
        <h3 className={`px-3 text-xs font-semibold uppercase tracking-wider ${sectionHeadingClass}`}>{title}</h3>
      )}
      {(!collapsible || expanded) &&
        items.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              isCurrent(item.href)
                ? isLightVariant
                  ? isFinanceVariant || isAssetsVariant
                    ? 'bg-coin-50 text-coin-900 ring-1 ring-inset ring-coin-100 dark:bg-coin-900/20 dark:text-coin-100 dark:ring-coin-800/50'
                    : isHrVariant
                      ? 'bg-amber-50 text-amber-950 ring-1 ring-inset ring-amber-100 dark:bg-amber-950/30 dark:text-amber-100 dark:ring-amber-900/50'
                      : isTrainingVariant
                      ? 'bg-coin-50 text-coin-900 ring-1 ring-inset ring-coin-100 dark:bg-coin-900/20 dark:text-coin-100 dark:ring-coin-800/50'
                      : 'bg-red-50 text-red-950 ring-1 ring-inset ring-red-100 dark:bg-red-950/40 dark:text-red-100 dark:ring-red-900/60'
                  : 'bg-red-800 text-white dark:bg-gray-800'
                : isLightVariant
                  ? 'text-gray-600 hover:bg-gray-50 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-900 dark:hover:text-white'
                  : 'text-red-100 hover:bg-red-800 hover:text-white dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white'
            }`}
          >
            <span className="flex-shrink-0">{item.icon}</span>
            <span className="ml-3 flex-1 truncate">{item.name}</span>
            {item.badge ? (
              <span
                className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white ${
                  isFinanceVariant || isAssetsVariant
                    ? 'bg-coin-700'
                    : isHrVariant
                      ? 'bg-amber-700'
                      : isTrainingVariant
                        ? 'bg-coin-700'
                      : isLightVariant
                        ? 'bg-red-800'
                        : 'bg-red-600'
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        ))}
    </div>
  );
}
