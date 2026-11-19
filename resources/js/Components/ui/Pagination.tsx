import React from 'react';
import { router } from '@inertiajs/react';
import type { FormDataConvertible } from '@inertiajs/core';

interface PaginationProps {
  currentPage: number;
  lastPage: number;
  total?: number;
  perPage?: number;
  from?: number;
  to?: number;
  /** Route name or URL to navigate to. If omitted, uses onPageChange callback. */
  baseUrl?: string;
  /** Query params to preserve when navigating */
  filters?: Record<string, FormDataConvertible>;
  /** Callback for page changes (alternative to baseUrl) */
  onPageChange?: (page: number) => void;
}

export function Pagination({
  currentPage,
  lastPage,
  total = 0,
  perPage = 20,
  from = 0,
  to = 0,
  baseUrl,
  filters = {},
  onPageChange,
}: PaginationProps) {
  if (lastPage <= 1) return null;

  const pageNumbers: (number | string)[] = [];
  let startPage = Math.max(1, currentPage - 2);
  let endPage = Math.min(lastPage, currentPage + 2);

  // Always show first page
  if (startPage > 1) {
    pageNumbers.push(1);
    if (startPage > 2) pageNumbers.push('...');
  }

  // Add pages around current page
  for (let i = startPage; i <= endPage; i++) {
    pageNumbers.push(i);
  }

  // Always show last page
  if (endPage < lastPage) {
    if (endPage < lastPage - 1) pageNumbers.push('...');
    pageNumbers.push(lastPage);
  }

  const goToPage = (page: number) => {
    if (onPageChange) {
      onPageChange(page);
    } else if (baseUrl) {
      router.get(baseUrl, { ...filters, page }, { preserveState: true });
    }
  };

  // Compute from/to if not provided
  const displayFrom = from || (total > 0 ? (currentPage - 1) * perPage + 1 : 0);
  const displayTo = to || Math.min(currentPage * perPage, total);

  const PageButton = ({ page, current }: { page: number; current: boolean }) => (
    <button
      onClick={() => goToPage(page)}
      type="button"
      className={`
        relative inline-flex items-center px-4 py-2 text-sm font-semibold
        focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950
        ${
          current
            ? 'z-10 bg-red-700 text-white'
            : 'text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-950 ring-1 ring-inset ring-gray-300 dark:ring-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900'
        }
      `}
    >
      {page}
    </button>
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-4 py-3 sm:px-6 rounded-b-lg">
      {/* Mobile: simple prev/next */}
      <div className="flex flex-1 justify-between sm:hidden">
        <button
          onClick={() => currentPage > 1 && goToPage(currentPage - 1)}
          disabled={currentPage === 1}
          type="button"
          className="relative inline-flex items-center rounded-md border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-950 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-60"
        >
          Previous
        </button>
        <span className="inline-flex items-center text-sm text-gray-500 dark:text-gray-400">
          {currentPage} / {lastPage}
        </span>
        <button
          onClick={() => currentPage < lastPage && goToPage(currentPage + 1)}
          disabled={currentPage === lastPage}
          type="button"
          className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 dark:border-gray-800 bg-white dark:bg-gray-950 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-900 disabled:opacity-60"
        >
          Next
        </button>
      </div>

      {/* Desktop: full pagination */}
      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
        <div>
          {total > 0 && (
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Showing <span className="font-medium">{displayFrom}</span> to{' '}
              <span className="font-medium">{displayTo}</span> of <span className="font-medium">{total}</span> results
            </p>
          )}
        </div>
        <div>
          <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
            <button
              onClick={() => currentPage > 1 && goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              type="button"
              className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 dark:ring-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 focus:z-20 disabled:opacity-60"
            >
              <span className="sr-only">Previous</span>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                  clipRule="evenodd"
                />
              </svg>
            </button>

            {pageNumbers.map((pageNum, idx) =>
              typeof pageNum === 'number' ? (
                <PageButton key={idx} page={pageNum} current={pageNum === currentPage} />
              ) : (
                <span
                  key={idx}
                  className="relative inline-flex items-center px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-950 ring-1 ring-inset ring-gray-300 dark:ring-gray-800"
                >
                  …
                </span>
              ),
            )}

            <button
              onClick={() => currentPage < lastPage && goToPage(currentPage + 1)}
              disabled={currentPage === lastPage}
              type="button"
              className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 dark:ring-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900 focus:z-20 disabled:opacity-60"
            >
              <span className="sr-only">Next</span>
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
