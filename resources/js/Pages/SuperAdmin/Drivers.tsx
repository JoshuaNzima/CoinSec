import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import useNotification from '@/Providers/useNotifications';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import DriverFilters from '@/Pages/SuperAdmin/DriverFilters';
import DriverTable, { type Guard } from '@/Pages/SuperAdmin/Drivers/DriverTable';
import DriverManagementDialogs from '@/Pages/SuperAdmin/Drivers/DriverManagementDialogs';
import type { DriverFormData } from '@/Components/Guards/DriverForm';

interface Filters {
  search?: string;
  status?: string;
  zone_id?: string;
  grade_id?: string;
  sort?: string;
  dir?: 'asc' | 'desc';
  per_page?: number | string;
}

interface Supervisor {
  id: number;
  name: string;
}
interface GradeOption {
  id: number;
  code: string;
  name: string;
}

interface DriversPageProps {
  guards: {
    data: Guard[];
    current_page?: number;
    last_page?: number;
    links?: Array<{ url: string | null; label: string; active: boolean }>;
  };
  filters: Filters;
  supervisors?: Supervisor[];
  grades?: GradeOption[];
  zones?: Array<{ id: number; name: string }>;
}

function appendDriverFormData(formData: FormData, form: DriverFormData): boolean {
  let hasPhoto = false;
  const entries: [string, unknown][] = Object.entries(form);

  entries.forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item) => formData.append(`${key}[]`, String(item)));
    } else if (typeof File !== 'undefined' && value instanceof File) {
      formData.append(key, value);
      if (key === 'photo') hasPhoto = true;
    } else {
      formData.append(key, String(value));
    }
  });

  return hasPhoto;
}

export default function SuperAdminDrivers({
  guards,
  filters,
  supervisors = [],
  grades = [],
  zones = [],
}: DriversPageProps) {
  const [search, setSearch] = React.useState(filters.search || '');
  const [status, setStatus] = React.useState<string>(filters.status || '');
  const [zoneId, setZoneId] = React.useState<string>(filters.zone_id || '');
  const [gradeId, setGradeId] = React.useState<string>(filters.grade_id || '');
  const [sort, setSort] = React.useState<string>(() => {
    if (filters.sort) return String(filters.sort);
    if (typeof window !== 'undefined') return window.localStorage.getItem('superadmin.drivers.sort') || 'name';
    return 'name';
  });
  const [dir, setDir] = React.useState<'asc' | 'desc'>(() => {
    if (filters.dir === 'desc') return 'desc';
    if (typeof window !== 'undefined')
      return window.localStorage.getItem('superadmin.drivers.dir') === 'desc' ? 'desc' : 'asc';
    return 'asc';
  });
  const [perPage, setPerPage] = React.useState<string>(() => {
    if (filters.per_page) return String(filters.per_page);
    if (typeof window !== 'undefined') return window.localStorage.getItem('superadmin.drivers.perPage') || '20';
    return '20';
  });
  const [loadingId, setLoadingId] = React.useState<number | null>(null);
  const [actionLoading, setActionLoading] = React.useState<Record<string, boolean>>({});
  const { push } = useNotification();

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('superadmin.drivers.sort', sort);
    window.localStorage.setItem('superadmin.drivers.dir', dir);
    window.localStorage.setItem('superadmin.drivers.perPage', perPage);
  }, [sort, dir, perPage]);

  // Modals
  const [showAdd, setShowAdd] = React.useState(false);
  const [showEdit, setShowEdit] = React.useState(false);
  const [showDetails, setShowDetails] = React.useState(false);
  const [showAssign, setShowAssign] = React.useState(false);
  const [showSupervisor, setShowSupervisor] = React.useState(false);
  const [selectedSupervisorId, setSelectedSupervisorId] = React.useState<string>('');
  const [selectedGuard, setSelectedGuard] = React.useState<any | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [photoCreate, setPhotoCreate] = React.useState<File | null>(null);
  const [photoEdit, setPhotoEdit] = React.useState<File | null>(null);
  const [selectedGuardIds, setSelectedGuardIds] = React.useState<number[]>([]);
  // Confirm & Reason modals
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [confirmTitle, setConfirmTitle] = React.useState('');
  const [confirmMessage, setConfirmMessage] = React.useState('');
  const [confirmAction, setConfirmAction] = React.useState<() => void>(() => {});
  const [reasonOpen, setReasonOpen] = React.useState(false);
  const [reasonTitle, setReasonTitle] = React.useState('');
  const [reasonMessage, setReasonMessage] = React.useState('');
  const [reasonSubmit, setReasonSubmit] = React.useState<((reason: string) => void) | null>(null);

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

  const applyFilters = () => {
    const query: Record<string, any> = {
      search: search || undefined,
      status: status || undefined,
      zone_id: zoneId || undefined,
      grade_id: gradeId || undefined,
      sort,
      dir,
      per_page: perPage,
    };
    router.get(safeRoute('superadmin.drivers'), query, { preserveState: true, preserveScroll: true });
  };
  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setZoneId('');
    setGradeId('');
    setSort('name');
    setDir('asc');
    setPerPage('20');
    router.get(safeRoute('superadmin.drivers'), {}, { preserveState: true, preserveScroll: true });
  };

  const handleExport = () => {
    const query: Record<string, any> = {
      search: search || undefined,
      status: status || undefined,
      zone_id: zoneId || undefined,
      grade_id: gradeId || undefined,
      sort,
      dir,
      employee_role: 'driver',
    };
    const url = safeRoute('admin.guards.export', query);
    window.location.href = url;
  };

  const openAdd = () => {
    setSelectedGuard(null);
    setShowAdd(true);
  };
  const openEdit = async (id: number) => {
    try {
      const res = await fetch(safeRoute('admin.guards.json', id));
      const data = await res.json();
      setSelectedGuard(data);
      setShowEdit(true);
    } catch {}
  };
  const openDetails = async (id: number) => {
    try {
      const res = await fetch(safeRoute('admin.guards.json', id));
      const data = await res.json();
      setSelectedGuard(data);
      setShowDetails(true);
    } catch {}
  };

  const submitCreate = async (form: DriverFormData) => {
    setSaving(true);
    const fd = new FormData();
    const appendedPhoto = appendDriverFormData(fd, form);
    if (!appendedPhoto && photoCreate) fd.append('photo', photoCreate);
    router.post(safeRoute('admin.guards.store'), fd, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowAdd(false);
        setPhotoCreate(null);
        push('Driver created');
      },
      onError: (errs) => {
        push(Object.values(errs)[0] || 'Failed to create driver', 'error');
      },
    });
  };

  const submitUpdate = async (form: DriverFormData) => {
    if (!selectedGuard) return;
    setSaving(true);
    const fd = new FormData();
    const appendedPhoto = appendDriverFormData(fd, form);
    fd.append('_method', 'PUT');
    if (!appendedPhoto && photoEdit) fd.append('photo', photoEdit);
    router.post(safeRoute('admin.guards.update', { guard: selectedGuard.id }), fd, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowEdit(false);
        setPhotoEdit(null);
        push('Driver updated');
      },
      onError: (errs) => {
        push(Object.values(errs)[0] || 'Failed to update driver', 'error');
      },
    });
  };

  const togglePageSelection = () => {
    const idsOnPage = guards.data.map((guard: Guard) => guard.id);
    const allSelected = idsOnPage.every((id: number) => selectedGuardIds.includes(id));
    if (allSelected) {
      setSelectedGuardIds((previous) => previous.filter((id) => !idsOnPage.includes(id)));
    } else {
      setSelectedGuardIds((previous) => Array.from(new Set([...previous, ...idsOnPage])));
    }
  };
  const toggleGuardSelection = (id: number) => {
    setSelectedGuardIds((previous) =>
      previous.includes(id) ? previous.filter((selectedId) => selectedId !== id) : [...previous, id],
    );
  };
  const assignSupervisor = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetIds = selectedGuardIds.length > 0 ? selectedGuardIds : selectedGuard?.id ? [selectedGuard.id] : [];
    if (!targetIds.length || !selectedSupervisorId) return;
    setActionLoading((previous) => ({ ...previous, assignSupervisor: true }));
    router.post(
      safeRoute('guards.assign-supervisor'),
      {
        guard_ids: targetIds,
        supervisor_id: Number(selectedSupervisorId),
      },
      {
        preserveScroll: true,
        onFinish: () => setActionLoading((previous) => ({ ...previous, assignSupervisor: false })),
        onSuccess: () => {
          setShowSupervisor(false);
          setSelectedGuardIds([]);
          router.reload();
          push('Supervisor assigned');
        },
        onError: (errs) => {
          push(Object.values(errs)[0] || 'Failed to assign supervisor', 'error');
        },
      },
    );
  };
  const unassignSupervisor = () => {
    const targetIds = selectedGuardIds.length > 0 ? selectedGuardIds : selectedGuard?.id ? [selectedGuard.id] : [];
    if (!targetIds.length) return;
    if (!confirm('Unassign supervisor from selected driver(s)?')) return;
    setActionLoading((previous) => ({ ...previous, unassignSupervisor: true }));
    router.post(
      safeRoute('guards.unassign-supervisor'),
      { guard_ids: targetIds },
      {
        preserveScroll: true,
        onFinish: () => setActionLoading((previous) => ({ ...previous, unassignSupervisor: false })),
        onSuccess: () => {
          setShowSupervisor(false);
          setSelectedGuardIds([]);
          router.reload();
          push('Supervisor unassigned');
        },
        onError: (errs) => {
          push(Object.values(errs)[0] || 'Failed to unassign supervisor', 'error');
        },
      },
    );
  };
  const deleteDriver = (guard: Guard) => {
    openConfirm('Delete driver', `Are you sure you want to delete ${guard.name}?`, () => {
      setLoadingId(guard.id);
      router.delete(safeRoute('admin.guards.destroy', { guard: guard.id }), {
        onFinish: () => setLoadingId(null),
        onSuccess: () => push('Driver deleted'),
        onError: (errs) => {
          setLoadingId(null);
          push(Object.values(errs)[0] || 'Failed to delete driver', 'error');
        },
      });
    });
  };
  const toggleDriverStatus = (guard: Guard) => {
    const isSuspending = guard.status === 'active';
    openConfirm(
      `${isSuspending ? 'Suspend' : 'Reinstate'} driver`,
      `${isSuspending ? 'Suspend' : 'Reinstate'} ${guard.name}?`,
      async () => {
        setLoadingId(guard.id);
        try {
          const routeName = isSuspending ? 'admin.guards.suspend' : 'admin.guards.reinstate';
          await router.post(safeRoute(routeName, { guard: guard.id }), {});
          push(`Driver ${guard.name} ${isSuspending ? 'suspended' : 'reinstated'}`);
        } catch (e) {
          push('Failed to update driver status');
        } finally {
          setLoadingId(null);
        }
      },
    );
  };
  const dismissDriver = (guard: Guard) => {
    openReason('Dismiss Driver', `Provide a reason (optional) for dismissing ${guard.name}`, async (reason: string) => {
      setLoadingId(guard.id);
      try {
        await router.post(safeRoute('admin.guards.dismiss', { guard: guard.id }), { reason });
        push(`Driver ${guard.name} dismissed`);
      } catch (e) {
        push('Failed to dismiss driver');
      } finally {
        setLoadingId(null);
      }
    });
  };
  const abscondDriver = (guard: Guard) => {
    openReason(
      'Mark as Absconded',
      `Provide a reason (optional) for marking ${guard.name} as absconded`,
      async (reason: string) => {
        setLoadingId(guard.id);
        try {
          await router.post(safeRoute('admin.guards.abscond', { guard: guard.id }), { reason });
          push(`Driver ${guard.name} marked absconded`);
        } catch (e) {
          push('Failed to mark absconded');
        } finally {
          setLoadingId(null);
        }
      },
    );
  };

  return (
    <AuthenticatedLayout header="Drivers Management">
      <Head title="Drivers" />
      <PageContainer>
        <PageHeader title={'Drivers Management'} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Drivers</h1>
              <p className="text-gray-600 dark:text-gray-300">Manage drivers (subset of guards)</p>
            </div>
            <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="px-4 py-2 border dark:border-gray-700 rounded bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200"
                title="Export CSV"
                aria-label="Export CSV"
              >
                <IconMapper name="FileDown" size={18} />
              </button>
              <button
                onClick={openAdd}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md transition-all transform hover:scale-105"
                title="Add Driver"
                aria-label="Add Driver"
              >
                <IconMapper name="Plus" size={20} />
                <span className="hidden sm:inline">Add Driver</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>

          <DriverFilters
            search={search}
            status={status}
            zoneId={zoneId}
            gradeId={gradeId}
            sort={sort}
            dir={dir}
            perPage={perPage}
            currentPage={guards.current_page}
            lastPage={guards.last_page}
            zones={zones}
            grades={grades}
            setSearch={setSearch}
            setStatus={setStatus}
            setZoneId={setZoneId}
            setGradeId={setGradeId}
            setSort={setSort}
            setDir={setDir}
            setPerPage={setPerPage}
            applyFilters={applyFilters}
            resetFilters={resetFilters}
          />

          <DriverTable
            guards={guards.data}
            currentPage={guards.current_page}
            lastPage={guards.last_page}
            links={guards.links}
            selectedGuardIds={selectedGuardIds}
            loadingId={loadingId}
            onTogglePageSelection={togglePageSelection}
            onToggleGuardSelection={toggleGuardSelection}
            onShowDetails={openDetails}
            onEdit={openEdit}
            onAssignSite={(guard) => {
              setSelectedGuard({ id: guard.id });
              setShowAssign(true);
            }}
            onAssignSupervisor={(id) => {
              setSelectedSupervisorId('');
              setShowSupervisor(true);
              setSelectedGuardIds([id]);
            }}
            onDelete={deleteDriver}
            onToggleStatus={toggleDriverStatus}
            onDismiss={dismissDriver}
            onAbscond={abscondDriver}
            onNavigate={(url) => router.get(url, {}, { preserveScroll: true, preserveState: true })}
          />

          <DriverManagementDialogs
            showAdd={showAdd}
            showEdit={showEdit}
            showDetails={showDetails}
            showAssign={showAssign}
            showSupervisor={showSupervisor}
            selectedGuard={selectedGuard}
            supervisors={supervisors}
            zones={zones}
            saving={saving}
            photoCreate={photoCreate}
            photoEdit={photoEdit}
            selectedSupervisorId={selectedSupervisorId}
            actionLoading={actionLoading}
            confirmOpen={confirmOpen}
            confirmTitle={confirmTitle}
            confirmMessage={confirmMessage}
            reasonOpen={reasonOpen}
            reasonTitle={reasonTitle}
            reasonMessage={reasonMessage}
            onCloseAdd={() => setShowAdd(false)}
            onCloseEdit={() => setShowEdit(false)}
            onCloseDetails={() => setShowDetails(false)}
            onCloseAssign={() => setShowAssign(false)}
            onCloseSupervisor={() => setShowSupervisor(false)}
            onPhotoCreateChange={setPhotoCreate}
            onPhotoEditChange={setPhotoEdit}
            onSubmitCreate={submitCreate}
            onSubmitUpdate={submitUpdate}
            onSupervisorChange={setSelectedSupervisorId}
            onSubmitSupervisor={assignSupervisor}
            onUnassignSupervisor={unassignSupervisor}
            onAssignSiteSuccess={() => push('Driver assigned to site')}
            onConfirm={() => {
              setConfirmOpen(false);
              confirmAction();
            }}
            onCancelConfirm={() => setConfirmOpen(false)}
            onSubmitReason={(reason) => {
              setReasonOpen(false);
              reasonSubmit && reasonSubmit(reason);
            }}
            onCancelReason={() => setReasonOpen(false)}
          />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
