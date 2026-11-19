import { safeRoute } from '@/utils/route';
import React from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import MobileGuardPagination from './MobileGuardPagination';
import type { GuardDirectoryListsProps } from './GuardDirectoryLists.types';

export default function InactiveGuardDirectory(props: GuardDirectoryListsProps) {
  const {
    view,
    inactiveGuards,
    can,
    processingId,
    setProcessingId,
    getInitials,
    getStatusColor,
    openDetails,
    openConfirm,
    push,
  } = props;

  return (
    <>
      {/* Mobile Cards - Inactive Guards */}
      {view === 'inactive' && inactiveGuards && (
        <div className="lg:hidden space-y-3">
          {inactiveGuards.data.map((guard) => (
            <Card key={guard.id} className="overflow-hidden border-l-4 border-l-red-500">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                      {getInitials(guard.name)}
                    </div>
                    <div>
                      <button onClick={() => openDetails(guard.id)} className="text-left">
                        <div className="font-medium text-gray-900 dark:text-gray-100 hover:underline">{guard.name}</div>
                      </button>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{guard.employee_id}</div>
                    </div>
                  </div>
                  <Badge className={getStatusColor(guard.status)}>{guard.status || 'Inactive'}</Badge>
                </div>

                <div className="mt-3 text-sm">
                  <div className="text-gray-500 dark:text-gray-400">Reason:</div>
                  <div className="text-gray-700 dark:text-gray-300 text-xs mt-1 line-clamp-2">
                    {guard.notes || 'No reason recorded'}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {can.reinstate && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={processingId === guard.id}
                      onClick={() =>
                        openConfirm(
                          'Reinstate Guard',
                          `Reinstate ${guard.name}? This will restore them to active duty.`,
                          () => {
                            setProcessingId(guard.id);
                            router.post(
                              safeRoute('admin.guards.reinstate', guard.id),
                              {},
                              {
                                preserveScroll: true,
                                onFinish: () => setProcessingId(null),
                                onSuccess: () => push('Guard reinstated', 'success'),
                                onError: (errs) => {
                                  setProcessingId(null);
                                  push(Object.values(errs)[0] || 'Failed to reinstate guard', 'error');
                                },
                              },
                            );
                          },
                        )
                      }
                      className="text-green-600"
                    >
                      <IconMapper
                        name={processingId === guard.id ? 'Loader2' : 'RotateCcw'}
                        size={16}
                        className={processingId === guard.id ? 'animate-spin' : ''}
                      />
                      <span className="ml-1">Reinstate</span>
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => openDetails(guard.id)}>
                    <IconMapper name="Eye" size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {view === 'inactive' && inactiveGuards && <MobileGuardPagination page={inactiveGuards} />}

      {/* Desktop Table - Inactive Guards */}
      {view === 'inactive' && inactiveGuards && (
        <Card className="hidden lg:block overflow-hidden border-t-4 border-t-red-500">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-800">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Guard
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Employee ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Reason / Notes
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {inactiveGuards.data.map((guard) => (
                  <tr key={guard.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-gray-500 to-gray-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {guard.name.charAt(0)}
                        </div>
                        <div>
                          <button onClick={() => openDetails(guard.id)} className="text-left hover:underline">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{guard.name}</div>
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300">{guard.employee_id}</td>
                    <td className="px-6 py-3">
                      <Badge className={getStatusColor(guard.status)}>{guard.status || 'Inactive'}</Badge>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300 max-w-xs">
                      <div className="truncate" title={guard.notes || ''}>
                        {guard.notes || 'No reason recorded'}
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-1">
                        {can.reinstate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={processingId === guard.id}
                            onClick={() =>
                              openConfirm(
                                'Reinstate Guard',
                                `Reinstate ${guard.name}? This will restore them to active duty.`,
                                () => {
                                  setProcessingId(guard.id);
                                  router.post(
                                    safeRoute('admin.guards.reinstate', guard.id),
                                    {},
                                    {
                                      preserveScroll: true,
                                      onFinish: () => setProcessingId(null),
                                      onSuccess: () => push('Guard reinstated', 'success'),
                                      onError: (errs) => {
                                        setProcessingId(null);
                                        push(Object.values(errs)[0] || 'Failed to reinstate guard', 'error');
                                      },
                                    },
                                  );
                                },
                              )
                            }
                            className="text-green-600"
                          >
                            <IconMapper
                              name={processingId === guard.id ? 'Loader2' : 'RotateCcw'}
                              size={16}
                              className={processingId === guard.id ? 'animate-spin' : ''}
                            />
                            <span className="ml-1">Reinstate</span>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" onClick={() => openDetails(guard.id)} title="View Details">
                          <IconMapper name="Eye" size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {inactiveGuards.current_page != null && inactiveGuards.last_page != null && (
            <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Page {inactiveGuards.current_page} of {inactiveGuards.last_page}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {inactiveGuards.links
                    ?.filter((link) => link.url !== null)
                    .map((link, index) => {
                      const url = link.url;
                      if (!url) return null;

                      return (
                      <button
                        key={`${link.label}-${index}`}
                        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                          link.active
                            ? 'bg-red-600 text-white'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
                        }`}
                        onClick={() => router.get(url, {}, { preserveScroll: true, preserveState: true })}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                      />
                      );
                    })}
              </div>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
