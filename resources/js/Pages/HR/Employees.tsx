import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PromoteGuardModal from '@/Components/HR/PromoteGuardModal';
import GuardDetailsModal from '@/Components/Guards/GuardDetailsModal';
import ConfirmModal from '@/Components/ConfirmModal';
import ReasonModal from '@/Components/ReasonModal';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import type { PageProps } from '@/types';
import type { Paginated } from '@/types/supervisor';
import { safeRoute } from '@/utils/route';
import { PageContainer } from '@/Components/ui/page-container';
import HRPageHeader from '@/Components/HR/HRPageHeader';
import { Tabs, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import EmptyState from '@/Components/ui/empty-state';


interface Guard {
  id: number;
  record_type: 'guard' | 'user';
  name: string;
  employee_id: string | null;
  email?: string | null;
  phone?: string | null;
  employee_role?: string | null;
  position?: string | null;
  position_paygroup?: string | null;
  roles: string[];
  status: string;
}

interface GuardDetailsData {
  id: number;
  name: string;
  employee_id: string;
  email?: string;
  phone?: string;
  status?: string;
  fingerprint_registered?: boolean;
  uniform_issued?: boolean;
  equipment_issued?: string[];
}

interface EmployeesPageProps extends PageProps {
  guards: Paginated<Guard> & {
    meta: { from: number | null; to: number | null; total: number; per_page: number; last_page: number };
    links: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: {
    search?: string;
    status?: string;
    per_page?: number | string;
    view?: 'active' | 'inactive';
    category?: string;
  };
  stats: { active: number; inactive: number };
  statusOptions: string[];
  zones: Array<{ id: number; name: string }>;
  positions: Record<
    string,
    {
      label: string;
      hierarchy: string | null;
      level: number | null;
      access_role: string | null;
    }
  >;
}

export default function HREmployees() {
  const { guards, filters, zones, positions, stats, statusOptions, auth } = usePage<EmployeesPageProps>().props;
  const view = filters?.view || 'active';
  const [category, setCategory] = useState(filters?.category || 'guards');
  const [search, setSearch] = useState(filters?.search || '');
  const [status, setStatus] = useState(filters?.status || '');
  const initialPerPage = Number(filters?.per_page ?? guards?.meta?.per_page ?? 20);
  const [perPage, setPerPage] = useState<number>(initialPerPage);
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [currentGuard, setCurrentGuard] = useState<Guard | null>(null);
  const [selectedGuardDetails, setSelectedGuardDetails] = useState<GuardDetailsData | null>(null);

  // Loading states for actions
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string>('');

  // Helper to get initials
  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Status color helper
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'absconded':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400';
      case 'dismissed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
    }
  };

  const setLoadingState = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const openDetails = async (guardId: number) => {
    setLoadingState(`details_${guardId}`, true);
    setError('');
    try {
      const res = await fetch(safeRoute('hr.employees.guards.json', guardId), {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Failed to load details');
      const data: GuardDetailsData = await res.json();
      setSelectedGuardDetails(data);
    } catch {
      setError('Failed to load guard details');
    } finally {
      setLoadingState(`details_${guardId}`, false);
    }
  };

  const handleComplianceUpdate = async (
    guardId: number,
    data: { fingerprint_registered?: boolean; uniform_issued?: boolean; equipment_issued?: string[] },
  ) => {
    try {
      const res = await fetch(safeRoute('admin.guards.compliance', guardId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
        },
        credentials: 'same-origin',
        body: JSON.stringify(data),
      });
      const result: { success: boolean; guard?: Partial<GuardDetailsData> } = await res.json();
      if (result.success && selectedGuardDetails) {
        setSelectedGuardDetails({
          ...selectedGuardDetails,
          ...result.guard,
        });
      }
    } catch (error) {
      console.error('Failed to update compliance:', error);
      setError('Failed to update compliance');
    }
  };

  // Confirm & Reason Modals
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTitle, setConfirmTitle] = useState('');
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmAction, setConfirmAction] = useState<() => void>(() => {});
  const [reasonOpen, setReasonOpen] = useState(false);
  const [reasonTitle, setReasonTitle] = useState('');
  const [reasonMessage, setReasonMessage] = useState('');
  const [reasonSubmit, setReasonSubmit] = useState<((reason: string) => void) | null>(null);

  const openConfirm = (title: string, message: string, action: () => void) => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmAction(() => action);
    setConfirmOpen(true);
  };
  const openReason = (title: string, message: string, submit: (reason: string) => void) => {
    setReasonTitle(title);
    setReasonMessage(message);
    setReasonSubmit(() => submit);
    setReasonOpen(true);
  };

  const onFilter = () => {
    router.get(
      safeRoute('hr.employees.index'),
      { search, status, category, per_page: perPage, view },
      { preserveState: true, replace: true },
    );
  };

  const changeView = (nextView: 'active' | 'inactive') => {
    setStatus('');
    router.get(
      safeRoute('hr.employees.index'),
      { search, category, per_page: perPage, view: nextView },
      { preserveState: true, replace: true },
    );
  };

  const changeCategory = (nextCategory: string) => {
    setCategory(nextCategory);
    setStatus('');
    router.get(
      safeRoute('hr.employees.index'),
      { search, per_page: perPage, view, category: nextCategory },
      { preserveState: true, replace: true },
    );
  };

  const employeeType = (employee: Guard): string => {
    if (employee.record_type === 'user') {
      return employee.roles?.map((role) => role.replaceAll('_', ' ')).join(', ') || 'Staff';
    }

    return positions?.[employee.position_paygroup || '']?.label
      || employee.position?.replaceAll('_', ' ')
      || employee.employee_role
      || 'Guard';
  };

  const openPromote = (guard: Guard) => {
    setCurrentGuard(guard);
    setPromoteOpen(true);
  };

  const doSuspend = (guard: Guard) => {
    openConfirm('Suspend guard', `Suspend ${guard.name}?`, () => {
      setLoadingState(`suspend_${guard.id}`, true);
      setError('');
      router.post(
        safeRoute('hr.guards.suspend', { guard: guard.id }),
        {},
        {
          preserveScroll: true,
          onFinish: () => setLoadingState(`suspend_${guard.id}`, false),
          onError: (errs) => setError(Object.values(errs)[0] || 'Failed to suspend'),
        },
      );
    });
  };
  const doReinstate = (guard: Guard) => {
    openConfirm('Reinstate guard', `Reinstate ${guard.name}?`, () => {
      setLoadingState(`reinstate_${guard.id}`, true);
      setError('');
      router.post(
        safeRoute('hr.guards.reinstate', { guard: guard.id }),
        {},
        {
          preserveScroll: true,
          onFinish: () => setLoadingState(`reinstate_${guard.id}`, false),
          onError: (errs) => setError(Object.values(errs)[0] || 'Failed to reinstate'),
        },
      );
    });
  };
  const doDismiss = (guard: Guard) => {
    openReason('Dismiss Guard', `Provide a reason (optional) for dismissing ${guard.name}`, (reason: string) => {
      setLoadingState(`dismiss_${guard.id}`, true);
      setError('');
      router.post(
        safeRoute('hr.guards.dismiss', { guard: guard.id }),
        { reason },
        {
          preserveScroll: true,
          onFinish: () => setLoadingState(`dismiss_${guard.id}`, false),
          onError: (errs) => setError(Object.values(errs)[0] || 'Failed to dismiss'),
        },
      );
    });
  };
  const doAbscond = (guard: Guard) => {
    openReason(
      'Mark as Absconded',
      `Provide a reason (optional) for marking ${guard.name} as absconded`,
      (reason: string) => {
        setLoadingState(`abscond_${guard.id}`, true);
        setError('');
        router.post(
          safeRoute('hr.guards.abscond', { guard: guard.id }),
          { reason },
          {
            preserveScroll: true,
            onFinish: () => setLoadingState(`abscond_${guard.id}`, false),
            onError: (errs) => setError(Object.values(errs)[0] || 'Failed to mark absconded'),
          },
        );
      },
    );
  };

  const handleSetRole = (guard: Guard) => {
    setLoadingState(`setrole_${guard.id}`, true);
    setError('');
    router.post(
      safeRoute('hr.guards.set-role', { guard: guard.id }),
      { employee_role: guard.employee_role === 'driver' ? 'guard' : 'driver' },
      {
        preserveScroll: true,
        onFinish: () => setLoadingState(`setrole_${guard.id}`, false),
        onError: (errs) => setError(Object.values(errs)[0] || 'Failed to set role'),
      },
    );
  };

  return (
    <AuthenticatedLayout header="Guards & Promotions" user={auth?.user}>
      <Head title="Guards & Promotions" />
      <PageContainer>
        <HRPageHeader
          title="Employees"
          description="Manage employee records, promotions, and employment status."
          actions={
            <>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Guard status views">
                {(['active', 'inactive'] as const).map((nextView) => (
                  <button
                    key={nextView}
                    type="button"
                    onClick={() => changeView(nextView)}
                    aria-pressed={view === nextView}
                    className={`rounded-lg px-4 py-2 text-sm font-medium ${
                      view === nextView
                        ? 'bg-coin-700 text-white'
                        : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
                    }`}
                  >
                    {nextView === 'active' ? 'Active' : 'Inactive'} ({stats[nextView]})
                  </button>
                ))}
              </div>
              {guards?.meta && (
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  {guards.meta.total || 0} employees
                </span>
              )}
            </>
          }
        />

      <Tabs value={category} onValueChange={changeCategory} className="mb-6">
        <TabsList className="flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-lg bg-white p-2 dark:bg-gray-800">
          <TabsTrigger value="guards">Guards</TabsTrigger>
          <TabsTrigger value="supervisors">Supervisors &amp; Sergeants</TabsTrigger>
          <TabsTrigger value="zone_commanders">Zone Commanders</TabsTrigger>
          <TabsTrigger value="drivers">Drivers</TabsTrigger>
          <TabsTrigger value="control_room_operators">Control-Room Operators</TabsTrigger>
          <TabsTrigger value="officers_managers">Officers &amp; Managers</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-6">
        {/* Filter Card */}
        <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
            <div className="relative">
              <IconMapper name="Search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, phone"
                className="w-full rounded-md border border-gray-300 dark:border-gray-600 pl-9 pr-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
              />
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
            >
              <option value="">All {view} statuses</option>
              {statusOptions.map((guardStatus) => (
                <option key={guardStatus} value={guardStatus}>
                  {guardStatus.replace('_', ' ')}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button onClick={onFilter} variant="outline" className="flex-1">
                <IconMapper name="Filter" size={16} className="mr-1" />
                Filter
              </Button>
              <Button
                onClick={() => {
                  setSearch('');
                  setStatus('');
                  router.get(safeRoute('hr.employees.index'), { view, category }, { preserveState: false });
                }}
                variant="ghost"
              >
                Reset
              </Button>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label className="text-sm text-gray-600 dark:text-gray-400">Per Page:</label>
              <select
                value={String(perPage)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setPerPage(v);
                  router.get(
                    safeRoute('hr.employees.index'),
                    { search, status, category, per_page: v, page: 1, view },
                    { preserveState: true },
                  );
                }}
                className="px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            {guards?.meta && (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Showing {guards.meta.from || 0} to {guards.meta.to || 0} of {guards.meta.total || 0}
              </span>
            )}
          </div>
        </Card>

        {/* Mobile Cards View */}
        <div className="lg:hidden space-y-3">
          {guards.data.length === 0 && (
            <EmptyState
              variant="card"
              title="No employees found"
              description="No employees match this category and its filters."
            />
          )}
          {guards.data.map((g) => (
            <Card key={`${g.record_type}-${g.id}`} className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {getInitials(g.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">{g.name}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{g.email || g.phone || '-'}</p>
                    </div>
                    <Badge className={getStatusColor(g.status)}>{g.status}</Badge>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {employeeType(g)}
                    </Badge>
                  </div>
                  {/* Mobile Actions */}
                  {g.record_type === 'guard' && <div className="flex flex-wrap gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDetails(g.id)}
                      disabled={loading[`details_${g.id}`]}
                      className="touch-target-min"
                    >
                      <IconMapper name="Eye" size={14} className="mr-1" />
                      View
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => openPromote(g)}
                      className="bg-indigo-600 hover:bg-indigo-700 touch-target-min"
                    >
                      Promote
                    </Button>
                    {g.status === 'active' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => doSuspend(g)}
                        disabled={loading[`suspend_${g.id}`]}
                        className="text-yellow-600 border-yellow-300 touch-target-min"
                      >
                        Suspend
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => doReinstate(g)}
                        disabled={loading[`reinstate_${g.id}`]}
                        className="text-emerald-600 border-emerald-300 touch-target-min"
                      >
                        Reinstate
                      </Button>
                    )}
                  </div>}
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Desktop Table View */}
        <Card className="hidden lg:block overflow-hidden dark:bg-gray-800 dark:border-gray-700">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {guards.data.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState
                        title="No employees found"
                        description="No employees match this category and its filters."
                      />
                    </td>
                  </tr>
                ) : guards.data.map((g) => (
                  <tr key={`${g.record_type}-${g.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white font-bold text-sm">
                          {getInitials(g.name)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-100">{g.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">ID: {g.employee_id || g.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-gray-100">{g.email || '-'}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{g.phone || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant="outline" className="text-xs">
                        {employeeType(g)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={getStatusColor(g.status)}>{g.status}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {g.record_type === 'guard' ? <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openDetails(g.id)}
                          disabled={loading[`details_${g.id}`]}
                          title="View Details"
                        >
                          <IconMapper name="Eye" size={16} />
                        </Button>
                        <Button size="sm" onClick={() => openPromote(g)} className="bg-indigo-600 hover:bg-indigo-700">
                          Promote
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSetRole(g)}
                          disabled={loading[`setrole_${g.id}`]}
                        >
                          {loading[`setrole_${g.id}`]
                            ? '...'
                            : g.employee_role === 'driver'
                              ? 'Set Guard'
                              : 'Set Driver'}
                        </Button>
                        {g.status === 'active' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => doSuspend(g)}
                            disabled={loading[`suspend_${g.id}`]}
                            className="text-yellow-600 border-yellow-300"
                          >
                            {loading[`suspend_${g.id}`] ? '...' : 'Suspend'}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => doReinstate(g)}
                            disabled={loading[`reinstate_${g.id}`]}
                            className="text-emerald-600 border-emerald-300"
                          >
                            {loading[`reinstate_${g.id}`] ? '...' : 'Reinstate'}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => doDismiss(g)}
                          disabled={loading[`dismiss_${g.id}`]}
                          className="text-rose-600 border-rose-300"
                        >
                          {loading[`dismiss_${g.id}`] ? '...' : 'Dismiss'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => doAbscond(g)}
                          disabled={loading[`abscond_${g.id}`]}
                          className="text-red-600 border-red-300"
                        >
                          {loading[`abscond_${g.id}`] ? '...' : 'Abscond'}
                        </Button>
                      </div> : <span className="text-sm text-gray-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Pagination */}
        {guards?.meta && guards.meta.last_page > 1 && (
          <div className="flex flex-wrap justify-center gap-2">
            {guards.links &&
              guards.links.map((link, index) => (
                <Link
                  key={index}
                  href={link.url || '#'}
                  className={`px-3 py-2 rounded text-sm ${
                    link.active
                      ? 'bg-red-600 text-white'
                      : link.url
                        ? 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700'
                        : 'bg-transparent text-gray-400 cursor-default'
                  }`}
                  dangerouslySetInnerHTML={{ __html: link.label }}
                />
              ))}
          </div>
        )}

        {error && <div className="text-sm text-red-600 dark:text-red-400 text-center">{error}</div>}
      </div>

      <PromoteGuardModal
        open={promoteOpen}
        guard={currentGuard}
        zones={zones || []}
        positions={positions || {}}
        routeName="hr.guards.promote"
        onClose={() => {
          setPromoteOpen(false);
          setCurrentGuard(null);
        }}
        onSuccess={() => router.reload()}
      />
      {/* Guard Details Modal */}
      <GuardDetailsModal
        open={!!selectedGuardDetails}
        onClose={() => setSelectedGuardDetails(null)}
        guard={selectedGuardDetails}
        scope="hr"
        onComplianceUpdate={handleComplianceUpdate}
      />
      {/* Confirm & Reason Modals */}
      <ConfirmModal
        open={confirmOpen}
        title={confirmTitle}
        message={confirmMessage}
        onConfirm={() => {
          setConfirmOpen(false);
          confirmAction();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
      <ReasonModal
        open={reasonOpen}
        title={reasonTitle}
        message={reasonMessage}
        confirmLabel="Submit"
        onConfirm={(reason) => {
          setReasonOpen(false);
          reasonSubmit && reasonSubmit(reason);
        }}
        onCancel={() => setReasonOpen(false)}
      />
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
