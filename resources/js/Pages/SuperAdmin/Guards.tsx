import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import type { GuardDetails } from '@/Components/Guards/GuardDetailsModal';
import IconMapper from '@/Components/IconMapper';
import useNotification from '@/Providers/useNotifications';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import DirectoryControls from './Guards/DirectoryControls';
import GuardDirectoryLists from './Guards/GuardDirectoryLists';
import GuardManagementDialogs from './Guards/GuardManagementDialogs';
import GuardsPageSummary from './Guards/GuardsPageSummary';

interface Guard {
  id: number;
  name: string;
  employee_id: string;
  phone?: string;
  status?: string;
  supervisor?: { id: number; name: string } | null;
  is_profile_complete?: boolean;
  site?: { id: number; name: string; client?: { name: string } } | null;
  notes?: string;
}

interface Filters {
  search?: string;
  status?: string;
  profile_status?: string;
}

interface Supervisor {
  id: number;
  name: string;
}
interface GuardsPageProps {
  guards: {
    data: Guard[];
    current_page?: number;
    last_page?: number;
    total?: number;
    links?: Array<{ url: string | null; label: string; active?: boolean }>;
  };
  inactiveGuards?: {
    data: Guard[];
    current_page?: number;
    last_page?: number;
    total?: number;
    links?: Array<{ url: string | null; label: string; active?: boolean }>;
  };
  filters: Filters & {
    status?: string;
    profile_status?: string;
    zone_id?: string;
    supervisor_id?: string;
    sort?: string;
    dir?: 'asc' | 'desc';
    per_page?: number | string;
    view?: string;
  };
  supervisors?: Supervisor[];
  zones?: Array<{ id: number; name: string }>;
  payrollGroups?: Record<string, { label: string; base_salary: number; is_position: boolean }>;
  stats?: { total: number; active: number; assigned: number; incomplete: number; inactive: number };
  can?: {
    suspend: boolean;
    dismiss: boolean;
    reinstate: boolean;
  };
}

export default function SuperAdminGuards({
  guards,
  inactiveGuards,
  filters,
  supervisors = [],
  zones = [],
  payrollGroups = {},
  stats: pageStats,
  can = { suspend: true, dismiss: true, reinstate: true },
}: GuardsPageProps) {
  const [search, setSearch] = React.useState(filters.search || '');
  const [status, setStatus] = React.useState<string>(filters.status || '');
  const [profileStatus, setProfileStatus] = React.useState<string>(filters.profile_status || '');
  const [zoneId, setZoneId] = React.useState<string>(filters.zone_id || '');
  const [supervisorId, setSupervisorId] = React.useState<string>(filters.supervisor_id || '');
  const [view, setView] = React.useState<string>(filters.view || 'active');
  const [sort, setSort] = React.useState<string>(() => {
    if (filters.sort) return String(filters.sort);
    if (typeof window !== 'undefined') return window.localStorage.getItem('superadmin.guards.sort') || 'name';
    return 'name';
  });
  const [dir, setDir] = React.useState<'asc' | 'desc'>(() => {
    if (filters.dir === 'desc') return 'desc';
    if (typeof window !== 'undefined')
      return window.localStorage.getItem('superadmin.guards.dir') === 'desc' ? 'desc' : 'asc';
    return 'asc';
  });
  const [perPage, setPerPage] = React.useState<string>(() => {
    if (filters.per_page) return String(filters.per_page);
    if (typeof window !== 'undefined') return window.localStorage.getItem('superadmin.guards.perPage') || '20';
    return '20';
  });
  const [processingId, setProcessingId] = React.useState<number | null>(null);
  const [actionLoading, setActionLoading] = React.useState<Record<string, boolean>>({});
  const { push } = useNotification();

  // Modals
  const [showAdd, setShowAdd] = React.useState(false);
  const [showEdit, setShowEdit] = React.useState(false);
  const [selectedGuardDetails, setSelectedGuardDetails] = React.useState<GuardDetails | null>(null);
  const [showAssign, setShowAssign] = React.useState(false);
  const [showPromote, setShowPromote] = React.useState(false);
  const [selectedGuard, setSelectedGuard] = React.useState<GuardDetails | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [selectedGuardIds, setSelectedGuardIds] = React.useState<number[]>([]);
  const [showSupervisor, setShowSupervisor] = React.useState(false);
  const [selectedSupervisorId, setSelectedSupervisorId] = React.useState<string>('');

  // Confirm & Reason modals
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [confirmTitle, setConfirmTitle] = React.useState('');
  const [confirmMessage, setConfirmMessage] = React.useState('');
  const [confirmAction, setConfirmAction] = React.useState<() => void>(() => {});
  const [reasonOpen, setReasonOpen] = React.useState(false);
  const [reasonTitle, setReasonTitle] = React.useState('');
  const [reasonMessage, setReasonMessage] = React.useState('');
  const [reasonSubmit, setReasonSubmit] = React.useState<((reason: string) => void) | null>(null);

  // Bulk import state
  const [importOpen, setImportOpen] = React.useState(false);
  const [importFile, setImportFile] = React.useState<File | null>(null);
  const [importProcessing, setImportProcessing] = React.useState(false);
  const [importAllowUpdates, setImportAllowUpdates] = React.useState(false);

  // Helper to get guard initials
  const getInitials = (name: string): string => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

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

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('superadmin.guards.sort', sort);
    window.localStorage.setItem('superadmin.guards.dir', dir);
    window.localStorage.setItem('superadmin.guards.perPage', perPage);
  }, [sort, dir, perPage]);

  React.useEffect(() => {
    if (filters.view && filters.view !== view) {
      setView(filters.view);
    }
  }, [filters.view, view]);

  const applyFilters = (viewOverride?: string) => {
    const currentView = viewOverride || view;
    const query: Record<string, string | undefined> = {
      search: search || undefined,
      status: currentView === 'inactive' ? undefined : status || undefined,
      profile_status: profileStatus || undefined,
      zone_id: zoneId || undefined,
      supervisor_id: supervisorId || undefined,
      sort,
      dir,
      per_page: perPage,
      view: currentView,
    };
    router.get(safeRoute('superadmin.guards'), query, { preserveState: false, preserveScroll: true });
  };

  const handleExport = () => {
    const query: Record<string, string | undefined> = {
      search: search || undefined,
      status: view === 'inactive' ? undefined : status || undefined,
      profile_status: profileStatus || undefined,
      zone_id: zoneId || undefined,
      supervisor_id: supervisorId || undefined,
      sort,
      dir,
    };
    const url = safeRoute('admin.guards.export', query);
    window.location.href = url;
  };

  const handleImport = () => {
    if (!importFile) return;
    setImportProcessing(true);
    const formData = new FormData();
    formData.append('file', importFile);
    formData.append('allow_updates', importAllowUpdates ? '1' : '0');
    router.post(safeRoute('superadmin.guards.bulk-import'), formData, {
      onSuccess: () => {
        setImportOpen(false);
        setImportFile(null);
        setImportAllowUpdates(false);
        setImportProcessing(false);
        router.reload();
      },
      onError: () => {
        setImportProcessing(false);
      },
    });
  };

  const downloadTemplate = () => {
    window.open(safeRoute('superadmin.guards.bulk-import-template'), '_blank');
  };

  const openAdd = () => {
    setSelectedGuard(null);
    setShowAdd(true);
  };
  const openEdit = async (guardId: number) => {
    try {
      const url = safeRoute('admin.guards.json', guardId);
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!res.ok) {
        console.error('Failed to fetch guard details:', res.status, res.statusText);
        push('Failed to load guard details. Please try again.', 'error');
        return;
      }
      const data = (await res.json()) as GuardDetails;
      setSelectedGuard(data);
      setShowEdit(true);
    } catch (e) {
      console.error('Error fetching guard details:', e);
      push('Failed to load guard details. Please try again.', 'error');
    }
  };
  const openDetails = async (guardId: number) => {
    try {
      const url = safeRoute('admin.guards.json', guardId);
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!res.ok) {
        console.error('Failed to fetch guard details:', res.status, res.statusText);
        push('Failed to load guard details. Please try again.', 'error');
        return;
      }
      const data = (await res.json()) as GuardDetails;
      setSelectedGuardDetails(data);
    } catch (e) {
      console.error('Error fetching guard details:', e);
      push('Failed to load guard details. Please try again.', 'error');
    }
  };
  const openPromote = async (guardId: number) => {
    try {
      const url = safeRoute('admin.guards.json', guardId);
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!res.ok) {
        console.error('Failed to fetch guard details:', res.status, res.statusText);
        push('Failed to load guard details. Please try again.', 'error');
        return;
      }
      const data = (await res.json()) as GuardDetails;
      setSelectedGuard(data);
      setShowPromote(true);
    } catch (e) {
      console.error('Error fetching guard details:', e);
      push('Failed to load guard details. Please try again.', 'error');
    }
  };
  const openAssign = (guardId: number) => {
    setSelectedGuard({ id: guardId, name: '', employee_id: '' });
    setShowAssign(true);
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
      const result = await res.json();
      if (result.success && selectedGuardDetails) {
        setSelectedGuardDetails({
          ...selectedGuardDetails,
          ...result.guard,
        });
      }
    } catch (error) {
      console.error('Failed to update compliance:', error);
      push('Failed to update compliance', 'error');
    }
  };

  const submitCreate = async (formData: FormData) => {
    setSaving(true);
    router.post(safeRoute('admin.guards.store'), formData, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowAdd(false);
        push('Guard created successfully', 'success');
      },
      onError: (errs) => {
        push(Object.values(errs)[0] || 'Failed to create guard', 'error');
      },
    });
  };

  const submitUpdate = async (formData: FormData) => {
    if (!selectedGuard) return;
    setSaving(true);
    router.post(safeRoute('admin.guards.update', { guard: selectedGuard.id }), formData, {
      preserveScroll: true,
      onFinish: () => setSaving(false),
      onSuccess: () => {
        setShowEdit(false);
        push('Guard updated successfully', 'success');
      },
      onError: (errs) => {
        push(Object.values(errs)[0] || 'Failed to update guard', 'error');
      },
    });
  };

  const toggleGuardSelected = (id: number) => {
    setSelectedGuardIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const toggleSelectAll = () => {
    const idsOnPage = guards.data.map((g: Guard) => g.id);
    const allSelected = idsOnPage.every((id: number) => selectedGuardIds.includes(id));
    if (allSelected) {
      setSelectedGuardIds((prev) => prev.filter((id) => !idsOnPage.includes(id)));
    } else {
      setSelectedGuardIds((prev) => Array.from(new Set([...prev, ...idsOnPage])));
    }
  };

  // Stats calculation from backend
  const stats = React.useMemo(() => {
    return {
      total: pageStats?.total ?? guards.total ?? guards.data.length,
      active: pageStats?.active ?? guards.data.filter((g: Guard) => g.status === 'active').length,
      inactive:
        pageStats?.inactive ??
        guards.data.filter((g: Guard) => ['inactive', 'suspended', 'dismissed', 'absconded'].includes(g.status || ''))
          .length,
      incomplete: pageStats?.incomplete ?? guards.data.filter((g: Guard) => g.is_profile_complete === false).length,
      assigned: pageStats?.assigned ?? guards.data.filter((g: Guard) => g.site).length,
    };
  }, [guards, pageStats]);

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
      case 'inactive':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300';
      case 'dismissed':
        return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
      case 'resigned':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300';
      case 'retired':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
      case 'absconded':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  return (
    <AuthenticatedLayout header="Guards Management">
      <Head title="Guards" />
      <PageContainer>
        <PageHeader title={'Guards Management'} />

        <div className="min-h-screen bg-red-50 dark:bg-gray-900">
          <GuardsPageSummary
            stats={stats}
            onExport={handleExport}
            onImport={() => setImportOpen(true)}
            onAdd={openAdd}
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            <DirectoryControls
              view={view}
              search={search}
              status={status}
              profileStatus={profileStatus}
              zoneId={zoneId}
              supervisorId={supervisorId}
              sort={sort}
              dir={dir}
              zones={zones}
              supervisors={supervisors}
              inactiveCount={inactiveGuards?.total ?? 0}
              currentPage={guards.current_page ?? '-'}
              lastPage={guards.last_page ?? '-'}
              onViewChange={(nextView) => {
                setView(nextView);
                applyFilters(nextView);
              }}
              setSearch={setSearch}
              applyFilters={() => applyFilters()}
              setStatus={setStatus}
              setProfileStatus={setProfileStatus}
              setZoneId={setZoneId}
              setSupervisorId={setSupervisorId}
              setSort={setSort}
              setDir={setDir}
            />

            <GuardDirectoryLists
              view={view}
              guards={guards}
              inactiveGuards={inactiveGuards}
              can={can}
              selectedGuardIds={selectedGuardIds}
              processingId={processingId}
              setProcessingId={setProcessingId}
              toggleGuardSelected={toggleGuardSelected}
              toggleSelectAll={toggleSelectAll}
              getInitials={getInitials}
              getStatusColor={getStatusColor}
              openDetails={openDetails}
              openEdit={openEdit}
              openAssign={openAssign}
              openPromote={openPromote}
              setSelectedSupervisorId={setSelectedSupervisorId}
              setShowSupervisor={setShowSupervisor}
              setSelectedGuardIds={setSelectedGuardIds}
              openReason={openReason}
              openConfirm={openConfirm}
              push={push}
            />
          </div>

          <GuardManagementDialogs
            showAdd={showAdd}
            setShowAdd={setShowAdd}
            showEdit={showEdit}
            setShowEdit={setShowEdit}
            selectedGuard={selectedGuard}
            setSelectedGuard={setSelectedGuard}
            selectedGuardDetails={selectedGuardDetails}
            setSelectedGuardDetails={setSelectedGuardDetails}
            showAssign={showAssign}
            setShowAssign={setShowAssign}
            showPromote={showPromote}
            setShowPromote={setShowPromote}
            saving={saving}
            supervisors={supervisors}
            zones={zones}
            payrollGroups={payrollGroups}
            submitCreate={submitCreate}
            submitUpdate={submitUpdate}
            handleComplianceUpdate={handleComplianceUpdate}
            showSupervisor={showSupervisor}
            setShowSupervisor={setShowSupervisor}
            selectedGuardIds={selectedGuardIds}
            setSelectedGuardIds={setSelectedGuardIds}
            selectedSupervisorId={selectedSupervisorId}
            setSelectedSupervisorId={setSelectedSupervisorId}
            actionLoading={actionLoading}
            setActionLoading={setActionLoading}
            confirmOpen={confirmOpen}
            setConfirmOpen={setConfirmOpen}
            confirmTitle={confirmTitle}
            confirmMessage={confirmMessage}
            confirmAction={confirmAction}
            reasonOpen={reasonOpen}
            setReasonOpen={setReasonOpen}
            reasonTitle={reasonTitle}
            reasonMessage={reasonMessage}
            reasonSubmit={reasonSubmit}
            importOpen={importOpen}
            setImportOpen={setImportOpen}
            importFile={importFile}
            setImportFile={setImportFile}
            importProcessing={importProcessing}
            importAllowUpdates={importAllowUpdates}
            setImportAllowUpdates={setImportAllowUpdates}
            handleImport={handleImport}
            downloadTemplate={downloadTemplate}
            push={push}
          />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
