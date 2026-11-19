import React from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import type { GuardPageData } from './GuardDirectoryLists.types';

interface MobileGuardPaginationProps {
  page: GuardPageData;
}

export default function MobileGuardPagination({ page }: MobileGuardPaginationProps) {
  if (!page.current_page || !page.last_page || page.last_page <= 1) {
    return null;
  }

  const previousLink = page.links?.find((link) => link.label.toLowerCase().includes('previous'));
  const nextLink = page.links?.find((link) => link.label.toLowerCase().includes('next'));

  return (
    <div className="mt-3 flex items-center justify-between gap-2 lg:hidden">
      <button
        type="button"
        aria-label="Previous page"
        onClick={() => {
          if (previousLink?.url) {
            router.get(previousLink.url, {}, { preserveScroll: true, preserveState: true });
          }
        }}
        disabled={!previousLink?.url}
        className="touch-target-min px-3 py-2 text-xs font-medium rounded border dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 disabled:opacity-50"
      >
        <IconMapper name="ChevronLeft" size={14} className="mr-1" />
        Prev
      </button>
      <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
        {page.current_page} / {page.last_page}
      </span>
      <button
        type="button"
        aria-label="Next page"
        onClick={() => {
          if (nextLink?.url) {
            router.get(nextLink.url, {}, { preserveScroll: true, preserveState: true });
          }
        }}
        disabled={!nextLink?.url}
        className="touch-target-min px-3 py-2 text-xs font-medium rounded border dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 disabled:opacity-50"
      >
        Next
        <IconMapper name="ChevronRight" size={14} className="ml-1" />
      </button>
    </div>
  );
}
