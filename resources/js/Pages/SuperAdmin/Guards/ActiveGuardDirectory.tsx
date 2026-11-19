import { safeRoute } from '@/utils/route';
import React from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import MobileGuardPagination from './MobileGuardPagination';
import type { GuardDirectoryListsProps } from './GuardDirectoryLists.types';

export default function ActiveGuardDirectory(props: GuardDirectoryListsProps) {
  const {
    view,
    guards,
    can,
    selectedGuardIds,
    processingId,
    setProcessingId,
    toggleGuardSelected,
    toggleSelectAll,
    getInitials,
    getStatusColor,
    openDetails,
    openEdit,
    openAssign,
    openPromote,
    setSelectedSupervisorId,
    setShowSupervisor,
    setSelectedGuardIds,
    openReason,
    push,
  } = props;

  return (
    <>
      {/* Mobile Cards - Active Guards */}
      {view === 'active' && (
        <div className="lg:hidden space-y-3">
          {guards.data.map((guard) => (
            <Card key={guard.id} className="overflow-hidden">
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 dark:border-gray-600"
                      checked={selectedGuardIds.includes(guard.id)}
                      onChange={() => toggleGuardSelected(guard.id)}
                    />
                    <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                      {getInitials(guard.name)}
                    </div>
                    <div>
                      <button onClick={() => openDetails(guard.id)} className="text-left">
                        <div className="font-medium text-gray-900 dark:text-gray-100 hover:underline">{guard.name}</div>
                      </button>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{guard.employee_id}</div>
                    </div>
                  </div>
                  <Badge className={getStatusColor(guard.status)}>{guard.status || 'Active'}</Badge>
                </div>

                {guard.is_profile_complete === false && (
                  <div className="mt-2">
                    <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200">
                      Profile incomplete
                    </Badge>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Supervisor:</span>
                    <div className="text-gray-700 dark:text-gray-300">{guard.supervisor?.name || 'Unassigned'}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Site:</span>
                    <div className="text-gray-700 dark:text-gray-300">{guard.site?.name || 'Unassigned'}</div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openDetails(guard.id)} title="View Details">
                    <IconMapper name="Eye" size={16} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(guard.id)}>
                    <IconMapper name="Pencil" size={16} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openAssign(guard.id)}>
                    <IconMapper name="MapPin" size={16} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openPromote(guard.id)}>
                    <IconMapper name="ArrowUpCircle" size={16} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedSupervisorId('');
                      setShowSupervisor(true);
                      setSelectedGuardIds([guard.id]);
                    }}
                  >
                    <IconMapper name="UserPlus" size={16} />
                  </Button>
                  {can.suspend && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={processingId === guard.id}
                      onClick={() =>
                        openReason(
                          'Suspend Guard',
                          `Suspend ${guard.name}? This will prevent them from being assigned to sites.`,
                          (reason) => {
                            setProcessingId(guard.id);
                            router.post(
                              safeRoute('admin.guards.suspend', guard.id),
                              { reason },
                              {
                                preserveScroll: true,
                                onFinish: () => setProcessingId(null),
                                onSuccess: () => push('Guard suspended', 'success'),
                                onError: (errs) => {
                                  setProcessingId(null);
                                  push(Object.values(errs)[0] || 'Failed to suspend guard', 'error');
                                },
                              },
                            );
                          },
                        )
                      }
                      className="text-yellow-600"
                    >
                      <IconMapper
                        name={processingId === guard.id ? 'Loader2' : 'Pause'}
                        size={16}
                        className={processingId === guard.id ? 'animate-spin' : ''}
                      />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {view === 'active' && <MobileGuardPagination page={guards} />}

      {/* Desktop Table - Active Guards */}
      {view === 'active' && (
        <Card className="hidden lg:block overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 dark:border-gray-600"
                      checked={
                        guards.data.length > 0 && guards.data.every((guard) => selectedGuardIds.includes(guard.id))
                      }
                      onChange={toggleSelectAll}
                    />
                  </th>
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
                    Supervisor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Site
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                {guards.data.map((guard) => (
                  <tr key={guard.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="rounded border-gray-300 dark:border-gray-600"
                        checked={selectedGuardIds.includes(guard.id)}
                        onChange={() => toggleGuardSelected(guard.id)}
                      />
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-rose-600 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-md">
                          {getInitials(guard.name)}
                        </div>
                        <div>
                          <button onClick={() => openDetails(guard.id)} className="text-left hover:underline">
                            <div className="font-medium text-gray-900 dark:text-gray-100">{guard.name}</div>
                          </button>
                          {guard.is_profile_complete === false && (
                            <Badge className="mt-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200 text-xs">
                              Profile incomplete
                            </Badge>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300">{guard.employee_id}</td>
                    <td className="px-6 py-3">
                      <Badge className={getStatusColor(guard.status)}>{guard.status || 'Active'}</Badge>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {guard.supervisor?.name || 'Unassigned'}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {guard.site ? (
                        <div>
                          <div className="font-medium">{guard.site.name}</div>
                          {guard.site.client && <div className="text-xs text-gray-500">{guard.site.client.name}</div>}
                        </div>
                      ) : (
                        <span className="text-gray-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openDetails(guard.id)} title="View Details">
                          <IconMapper name="Eye" size={16} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(guard.id)} title="Edit">
                          <IconMapper name="Pencil" size={16} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openAssign(guard.id)} title="Assign Site">
                          <IconMapper name="MapPin" size={16} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openPromote(guard.id)} title="Promote">
                          <IconMapper name="ArrowUpCircle" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedSupervisorId('');
                            setShowSupervisor(true);
                            setSelectedGuardIds([guard.id]);
                          }}
                          title="Assign Supervisor"
                        >
                          <IconMapper name="UserPlus" size={16} />
                        </Button>
                        {/* Action Dropdown */}
                        <div className="relative group">
                          <Button variant="ghost" size="sm" className="text-gray-600">
                            <IconMapper name="MoreVertical" size={16} />
                          </Button>
                          <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                            {can.suspend && (
                              <button
                                disabled={processingId === guard.id}
                                onClick={() =>
                                  openReason('Suspend Guard', `Suspend ${guard.name}?`, (reason) => {
                                    setProcessingId(guard.id);
                                    router.post(
                                      safeRoute('admin.guards.suspend', guard.id),
                                      { reason },
                                      {
                                        preserveScroll: true,
                                        onFinish: () => setProcessingId(null),
                                        onSuccess: () => push('Guard suspended', 'success'),
                                        onError: (errs) => {
                                          setProcessingId(null);
                                          push(Object.values(errs)[0] || 'Failed to suspend guard', 'error');
                                        },
                                      },
                                    );
                                  })
                                }
                                className="w-full px-4 py-2 text-left text-sm text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 first:rounded-t-lg disabled:opacity-50"
                              >
                                <IconMapper
                                  name={processingId === guard.id ? 'Loader2' : 'Pause'}
                                  size={14}
                                  className={`inline mr-2 ${processingId === guard.id ? 'animate-spin' : ''}`}
                                />
                                Suspend
                              </button>
                            )}
                            {can.dismiss && (
                              <button
                                disabled={processingId === guard.id}
                                onClick={() =>
                                  openReason(
                                    'Dismiss Guard',
                                    `Dismiss ${guard.name}? This action cannot be undone.`,
                                    (reason) => {
                                      setProcessingId(guard.id);
                                      router.post(
                                        safeRoute('admin.guards.dismiss', guard.id),
                                        { reason },
                                        {
                                          preserveScroll: true,
                                          onFinish: () => setProcessingId(null),
                                          onSuccess: () => push('Guard dismissed', 'success'),
                                          onError: (errs) => {
                                            setProcessingId(null);
                                            push(Object.values(errs)[0] || 'Failed to dismiss guard', 'error');
                                          },
                                        },
                                      );
                                    },
                                  )
                                }
                                className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                              >
                                <IconMapper
                                  name={processingId === guard.id ? 'Loader2' : 'UserX'}
                                  size={14}
                                  className={`inline mr-2 ${processingId === guard.id ? 'animate-spin' : ''}`}
                                />
                                Dismiss
                              </button>
                            )}
                            <button
                              disabled={processingId === guard.id}
                              onClick={() =>
                                openReason('Mark as Resigned', `${guard.name} has resigned?`, (reason) => {
                                  setProcessingId(guard.id);
                                  router.post(
                                    safeRoute('admin.guards.resign', guard.id),
                                    { reason },
                                    {
                                      preserveScroll: true,
                                      onFinish: () => setProcessingId(null),
                                      onSuccess: () => push('Guard marked as resigned', 'success'),
                                      onError: (errs) => {
                                        setProcessingId(null);
                                        push(Object.values(errs)[0] || 'Failed to mark guard as resigned', 'error');
                                      },
                                    },
                                  );
                                })
                              }
                              className="w-full px-4 py-2 text-left text-sm text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-900/20 disabled:opacity-50"
                            >
                              <IconMapper
                                name={processingId === guard.id ? 'Loader2' : 'LogOut'}
                                size={14}
                                className={`inline mr-2 ${processingId === guard.id ? 'animate-spin' : ''}`}
                              />
                              Resigned
                            </button>
                            <button
                              disabled={processingId === guard.id}
                              onClick={() =>
                                openReason('Mark as Retired', `${guard.name} has retired?`, (reason) => {
                                  setProcessingId(guard.id);
                                  router.post(
                                    safeRoute('admin.guards.resign', guard.id),
                                    { reason, status: 'retired' },
                                    {
                                      preserveScroll: true,
                                      onFinish: () => setProcessingId(null),
                                      onSuccess: () => push('Guard marked as retired', 'success'),
                                      onError: (errs) => {
                                        setProcessingId(null);
                                        push(Object.values(errs)[0] || 'Failed to mark guard as retired', 'error');
                                      },
                                    },
                                  );
                                })
                              }
                              className="w-full px-4 py-2 text-left text-sm text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 last:rounded-b-lg disabled:opacity-50"
                            >
                              <IconMapper
                                name={processingId === guard.id ? 'Loader2' : 'Crown'}
                                size={14}
                                className={`inline mr-2 ${processingId === guard.id ? 'animate-spin' : ''}`}
                              />
                              Retired
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-2 sm:px-4 py-2 sm:py-3 border-t border-gray-200 dark:border-gray-700">
            <div className="hidden sm:flex sm:flex-row items-center justify-between gap-3">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Page {guards.current_page ?? '-'} of {guards.last_page ?? '-'}
              </div>
              <div className="flex flex-wrap items-center gap-2 justify-end">
                {guards.links
                    ?.filter((link) => link.url !== null)
                    .map((link, index) => {
                      const url = link.url;
                      if (!url) return null;

                      return (
                      <button
                        key={`${link.label}-${index}`}
                        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors touch-target-min ${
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
          </div>
        </Card>
      )}
    </>
  );
}
