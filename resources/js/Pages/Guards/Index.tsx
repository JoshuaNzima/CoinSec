import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import GuardFilterBar from '@/Components/Guards/GuardFilterBar';
import GuardBulkBar from '@/Pages/Guards/components/GuardBulkBar';
import GuardListSection from '@/Pages/Guards/components/GuardListSection';
import GuardScanStatus from '@/Pages/Guards/components/GuardScanStatus';
import BulkCheckInDialog from '@/Pages/Guards/components/BulkCheckInDialog';
import BulkCheckOutDialog from '@/Pages/Guards/components/BulkCheckOutDialog';
import CheckInDialog from '@/Pages/Guards/components/CheckInDialog';
import CheckOutDialog from '@/Pages/Guards/components/CheckOutDialog';
import MarkAbsentDialog from '@/Pages/Guards/components/MarkAbsentDialog';
import PromoteGuardModal from '@/Components/HR/PromoteGuardModal';
import ImportGuardsDialog from '@/Pages/Guards/components/ImportGuardsDialog';
import GuardManageToolbar from '@/Pages/Guards/components/GuardManageToolbar';
import GuardManageDialogs from '@/Pages/Guards/components/GuardManageDialogs';
import GuardRowManageActions from '@/Pages/Guards/components/GuardRowManageActions';
import { guardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import { guardManageActions } from '@/Pages/Guards/guardManageActions';
import { guardFilterVisibility, guardModeCopy, guardModeFeatures } from '@/Pages/Guards/guardModes';
import { toGuardsPaginator } from '@/Pages/Guards/guardPaginator';
import { normaliseGuardRow } from '@/Pages/Guards/guardRows';
import { fetchGuardRecord } from '@/Pages/Guards/guardRecordApi';
import useGuardAttendance, { defaultSiteId } from '@/Pages/Guards/useGuardAttendance';
import useGuardListFilters, { type GuardListFilterApi } from '@/Pages/Guards/useGuardListFilters';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { GuardRow, GuardsIndexPageProps, GuardsMode } from '@/types/guards';
import type { GuardManageRequest } from '@/Pages/Guards/guardManageRequest';
import type { GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import { showAlert } from '@/Components/ui/dialog-service';


type GuardsPageProps = PageProps & GuardsIndexPageProps;

/**
 * Narrow the loaded page against the active filters.
 *
 * The server is authoritative - it already filtered the query it was given -
 * so this only drops rows the browser can *prove* do not match. That keeps a
 * control working for a controller that does not filter that column in SQL
 * (the read-only directory filters guard type in the browser only), without
 * ever discarding a row just because it does not carry the field.
 */
function matchesFilters(guard: GuardRow, filters: GuardListFilterApi): boolean {
  const term = filters.search.trim().toLowerCase();

  if (
    term !== '' &&
    !guard.name.toLowerCase().includes(term) &&
    !guard.employee_id.toLowerCase().includes(term) &&
    !(guard.phone ?? '').toLowerCase().includes(term) &&
    !(guard.email ?? '').toLowerCase().includes(term) &&
    !(guard.current_assignment?.site_name ?? '').toLowerCase().includes(term)
  ) {
    return false;
  }

  if (
    filters.profileStatus !== '' &&
    guard.is_profile_complete !== undefined &&
    (filters.profileStatus === 'complete') !== guard.is_profile_complete
  ) {
    return false;
  }

  const onDuty = Boolean(guard.is_on_duty || guard.attendance?.check_in_time);

  if (filters.status !== '' && guard.status !== filters.status) return false;

  if (filters.guardType !== '' && guard.guard_type !== undefined && guard.guard_type !== filters.guardType) {
    return false;
  }

  if (filters.onDuty && !onDuty) return false;

  // Zone, grade and supervisor are filtered in SQL wherever their dropdown is
  // offered, and the row only sometimes carries the id - so they narrow here
  // only when the id is actually present.
  if (filters.zoneId !== '' && guard.zone !== undefined && guard.zone?.id !== Number(filters.zoneId)) return false;
  if (filters.gradeId !== '' && guard.grade !== undefined && guard.grade?.id !== Number(filters.gradeId)) return false;
  if (
    filters.supervisorId !== '' &&
    guard.supervisor !== undefined &&
    guard.supervisor?.id !== Number(filters.supervisorId)
  ) {
    return false;
  }

  return true;
}

/**
 * The unified guards page (design contract section 9; Guards Access plan).
 *
 * One page, several modes. Which controls exist is decided by the mode's feature
 * flags; every server payload is normalised at the boundary so the body only
 * ever reads one shape, and every write goes to the route the mode resolved in
 * `guardActionRoutes`.
 *
 * The management surfaces (Control Room and Admin) additionally get the
 * record actions - add, edit, assign, compliance, lifecycle - which are
 * composed in `GuardManageDialogs` and opened through the single
 * `GuardManageRequest` this page holds.
 */
export default function GuardsIndex() {
  const {
    auth,
    guards,
    sites = [],
    stats,
    filters = {},
    mode = 'view-only',
    activeScan = null,
    requireSiteScan = false,
    zones = [],
    grades = [],
    clients = [],
    supervisors = [],
    leaders = [],
    standbyGuards = [],
    payrollGroups = {},
    canManagePayrollGroup = false,
    canPromoteGuards = false,
    canUnassignSupervisor = false,
    canManageAttendance,
  } = usePage<GuardsPageProps>().props;

  // A controller always sends one of the modes, but a stale cache can hand the
  // page nothing; resolving once keeps every consumer below on a real mode.
  const resolvedMode: GuardsMode = mode;

  const modeFeatures = guardModeFeatures(resolvedMode);
  const features =
    canManageAttendance === false
      ? {
          ...modeFeatures,
          quickPresent: false,
          quickAbsent: false,
          checkIn: false,
          checkOut: false,
          bulkCheckInOut: false,
        }
      : modeFeatures;
  const visibility = guardFilterVisibility(resolvedMode);
  const copy = guardModeCopy(resolvedMode);
  const routes = useMemo(() => guardActionRoutes(resolvedMode), [resolvedMode]);
  const manage = useMemo(() => guardManageActions(resolvedMode), [resolvedMode]);

  const paginator = useMemo(() => toGuardsPaginator(guards), [guards]);
  const siteOptions = Array.isArray(sites) ? sites : [];
  const zoneOptions = Array.isArray(zones) ? zones : [];
  const gradeOptions = Array.isArray(grades) ? grades : [];
  const clientOptions = Array.isArray(clients) ? clients : [];
  const supervisorOptions = Array.isArray(supervisors) ? supervisors : [];
  const leaderOptions = Array.isArray(leaders) ? leaders : [];
  const promotionPositions = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(payrollGroups)
          .filter(([, group]) => group.is_position)
          .map(([key, group]) => [
            key,
            {
              label: group.label,
              hierarchy: group.hierarchy ?? null,
              level: group.level ?? null,
              access_role: group.access_role ?? null,
            },
          ]),
      ),
    [payrollGroups],
  );
  const openPromote = useCallback(async (guard: GuardRow) => {
    try {
      const record = await fetchGuardRecord(routes, guard.id);
      if (!record) throw new Error('The guard details endpoint is unavailable.');

      setPromotingGuard({
        ...guard,
        email: typeof record.email === 'string' ? record.email : guard.email,
        position_paygroup:
          typeof record.position_paygroup === 'string' ? record.position_paygroup : guard.position_paygroup ?? null,
      });
    } catch (error: unknown) {
      void showAlert(error instanceof Error ? error.message : 'Could not load guard details.');
    }
  }, [routes]);

  // Filters re-fetch *this* page, not `guards.index`. Five controllers render
  // this component at multiple URLs, so the list, its pagination and its filter
  // round trips all have to stay on the path the browser is already on - a
  // named route here would send a Control Room filter through the read-only
  // directory and silently lose the operator's scope.
  const indexUrl = typeof window === 'undefined' ? safeRoute('guards.index') : window.location.pathname;

  const listFilters = useGuardListFilters(filters ?? {}, indexUrl);
  const attendance = useGuardAttendance(resolvedMode);

  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [checkingIn, setCheckingIn] = useState<GuardRow | null>(null);
  const [checkingOut, setCheckingOut] = useState<GuardRow | null>(null);
  const [markingAbsent, setMarkingAbsent] = useState<GuardRow | null>(null);
  const [bulkCheckingIn, setBulkCheckingIn] = useState(false);
  const [bulkCheckingOut, setBulkCheckingOut] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [promotingGuard, setPromotingGuard] = useState<GuardRow | null>(null);

  // The one management dialog that is open, and whether it is mid-submit.
  const [request, setRequest] = useState<GuardManageRequest | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [paginator.current_page]);

  const rows = useMemo(
    () => paginator.data.map(normaliseGuardRow).filter((guard) => matchesFilters(guard, listFilters)),
    [paginator.data, listFilters],
  );

  const canAct = requireSiteScan ? activeScan !== null : true;
  const fallbackSiteId = defaultSiteId(siteOptions);

  const closeManage = useCallback(() => setRequest(null), []);

  const openAdd = useCallback(() => setRequest({ kind: 'add' }), []);

  const openView = useCallback((guard: GuardRow) => setRequest({ kind: 'view', guard }), []);

  const openAssignSite = useCallback((guard: GuardRow) => setRequest({ kind: 'assign-site', guard }), []);

  const openAssignSupervisor = useCallback((guards: GuardRow[]) => {
    setRequest({ kind: 'assign-supervisor', guards });
  }, []);

  const openStatus = useCallback((guard: GuardRow, action: GuardStatusAction) => {
    setRequest({ kind: 'status', guard, action });
  }, []);

  const openBulkCover = useCallback(() => setRequest({ kind: 'bulk-cover' }), []);

  /**
   * Open the edit form.
   *
   * Control Room caps a guard at three edits, and the count is only on the full
   * record, so the record is fetched first and the limit checked before the
   * form opens rather than letting the save fail.
   */
  const openEdit = useCallback(
    async (guard: GuardRow) => {
      try {
        const record = await fetchGuardRecord(routes, guard.id);
        if (!record) return;

        const editCount = Number(record.edit_count ?? 0);
        if (resolvedMode === 'control-room' && editCount >= 3) {
          await showAlert(`${guard.name} has reached the maximum of 3 edits. An administrator has to make further changes.`);
          return;
        }

        setRequest({ kind: 'edit', guard, record });
      } catch (error) {
        await showAlert(error instanceof Error ? error.message : 'Could not load guard details.');
      }
    },
    [resolvedMode, routes],
  );

  const submitGuardForm = useCallback(
    (target: GuardManageRequest, data: FormData) => {
      if (target.kind !== 'add' && target.kind !== 'edit') return;

      const url =
        target.kind === 'add'
          ? routes.guardStore === null
            ? null
            : safeRoute(routes.guardStore)
          : routes.guardUpdate === null
            ? null
            : safeRoute(routes.guardUpdate, target.guard.id);
      if (url === null || url === '#') return;

      setProcessing(true);
      router.post(url, data, {
        preserveScroll: true,
        onSuccess: () => {
          closeManage();
          router.reload();
        },
        onFinish: () => setProcessing(false),
      });
    },
    [closeManage, routes],
  );

  const toggleSelect = (id: number) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((current) => (current.size === rows.length ? new Set() : new Set(rows.map((guard) => guard.id))));
  };

  const clearSelection = () => setSelectedIds(new Set());

  const kpis = [
    {
      icon: <IconMapper name="Users" size={20} />,
      title: 'Total guards',
      value: stats?.total ?? paginator.total,
      subtitle: 'In your scope',
      color: 'blue' as const,
    },
    {
      icon: <IconMapper name="UserCheck" size={20} />,
      title: 'Active',
      value: stats?.active ?? 0,
      subtitle: 'Currently active',
      color: 'green' as const,
    },
    {
      icon: <IconMapper name="ShieldCheck" size={20} />,
      title: 'On duty',
      value: stats?.on_duty ?? 0,
      subtitle: 'Checked in now',
      color: 'cyan' as const,
    },
    {
      icon: <IconMapper name="Clock" size={20} />,
      title: 'Off duty',
      value: stats?.off_duty ?? 0,
      subtitle: 'Not on shift',
      color: 'amber' as const,
    },
  ];

  // The export carries the filters the operator applied, so the CSV matches
  // the list they are looking at rather than the whole scope.
  const exportQuery = useMemo<Record<string, string | number>>(
    () => ({
      ...listFilters.pageQuery,
      ...(listFilters.zoneId !== '' ? { zone_id: listFilters.zoneId } : {}),
      ...(listFilters.clientId !== '' ? { client_id: listFilters.clientId } : {}),
      ...(listFilters.supervisorId !== '' ? { supervisor_id: listFilters.supervisorId } : {}),
      ...(listFilters.gradeId !== '' ? { grade_id: listFilters.gradeId } : {}),
    }),
    [listFilters.pageQuery, listFilters.zoneId, listFilters.clientId, listFilters.supervisorId, listFilters.gradeId],
  );

  return (
    <AuthenticatedLayout header={copy.title} user={auth.user}>
      <Head title={copy.title} />

      <PageContainer>
        <PageHeader
          title={copy.title}
          description={copy.description}
          actions={
            <>
              {features.scanner ? (
                <GuardScanStatus
                  activeScan={activeScan ?? null}
                  requireSiteScan={requireSiteScan ?? false}
                  onOpenScanner={() => setScannerOpen(true)}
                />
              ) : null}

              <GuardManageToolbar
                features={features}
                routes={routes}
                exportQuery={exportQuery}
                busy={attendance.submitting || processing}
                onAdd={openAdd}
                onBulkCover={openBulkCover}
                onImport={() => setImportOpen(true)}
              />
            </>
          }
        />

        {filters?.view !== undefined && typeof stats?.inactive === 'number' && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Guard status views">
            {(['active', 'inactive'] as const).map((view) => (
              <button
                key={view}
                type="button"
                onClick={() =>
                  router.get(
                    indexUrl,
                    { ...listFilters.pageQuery, view, status: '' },
                    { preserveState: false, preserveScroll: true, replace: true },
                  )
                }
                aria-pressed={(filters?.view ?? 'active') === view}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  (filters?.view ?? 'active') === view
                    ? 'bg-coin-700 text-white'
                    : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800'
                }`}
              >
                {view === 'active' ? 'Active' : 'Inactive'} ({stats?.[view] ?? 0})
              </button>
            ))}
          </div>
        )}

        <StatGrid>
          {kpis.map((kpi) => (
            <StatCard key={kpi.title} {...kpi} />
          ))}
        </StatGrid>

        <GuardFilterBar
          searchTerm={listFilters.search}
          onSearchChange={listFilters.setSearch}
          filterStatus={listFilters.status}
          onFilterStatusChange={listFilters.setStatus}
          filterProfileStatus={listFilters.profileStatus}
          onFilterProfileStatusChange={listFilters.setProfileStatus}
          filterGuardType={listFilters.guardType}
          onFilterGuardTypeChange={listFilters.setGuardType}
          sortField={listFilters.sort}
          sortDirection={listFilters.dir}
          onSortChange={listFilters.setSort}
          enabled={{
            search: features.searchFilter,
            status: resolvedMode === 'admin' || resolvedMode === 'operations' || resolvedMode === 'hr',
            profileStatus: resolvedMode === 'admin',
            statusSort: resolvedMode === 'admin',
            supervisorSort: resolvedMode === 'admin',
            guardType: features.guardType,
            zone: visibility.zone,
            client: visibility.client,
            supervisor: visibility.supervisor,
            grade: visibility.grade,
            sort: features.sort,
            onDuty: visibility.onDuty,
          }}
          bulkMode={bulkMode}
          onToggleBulkMode={
            features.bulkCheckInOut
              ? () => {
                  setBulkMode((open) => !open);
                  clearSelection();
                }
              : undefined
          }
          totalCount={paginator.total}
          filteredCount={rows.length}
          zones={zoneOptions}
          clients={clientOptions}
          supervisors={supervisorOptions}
          grades={gradeOptions}
          zoneId={listFilters.zoneId}
          onZoneChange={listFilters.setZoneId}
          clientId={listFilters.clientId}
          onClientChange={listFilters.setClientId}
          supervisorId={listFilters.supervisorId}
          onSupervisorChange={listFilters.setSupervisorId}
          allowUnassignedSupervisor={canUnassignSupervisor}
          gradeId={listFilters.gradeId}
          onGradeChange={listFilters.setGradeId}
          onDuty={listFilters.onDuty}
          onOnDutyChange={listFilters.setOnDuty}
        />

        {bulkMode && selectedIds.size > 0 ? (
          <GuardBulkBar
            selectedCount={selectedIds.size}
            canCheckIn={features.bulkCheckInOut}
            canCheckOut={features.bulkCheckInOut}
            canAct={canAct}
            busy={attendance.submitting}
            onCheckIn={() => setBulkCheckingIn(true)}
            onCheckOut={() => setBulkCheckingOut(true)}
            onClear={clearSelection}
          />
        ) : null}

        <GuardListSection
          paginator={paginator}
          rows={rows}
          features={features}
          showAssignment={visibility.zone || visibility.client}
          showZone={visibility.zone}
          showSupervisor={visibility.supervisor}
          canAct={canAct}
          busy={attendance.submitting || processing}
          bulkMode={bulkMode}
          selectedIds={selectedIds}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          pageFilters={listFilters.pageQuery}
          indexUrl={indexUrl}
          detailRouteFor={(guard) =>
            resolvedMode === 'attendance-full'
              ? safeRoute('supervisor.guards.show', { guard: guard.id })
              : resolvedMode === 'operations'
                ? safeRoute('operations.guards.show', { guard: guard.id })
                : undefined
          }
          onCheckIn={setCheckingIn}
          onCheckOut={setCheckingOut}
          onQuickPresent={(guard) =>
            attendance.quickPresent(
              guard,
              resolvedMode === 'control-room' ? guard.active_assignment?.site_id ?? null : fallbackSiteId,
              activeScan ?? null,
            )
          }
          onQuickAbsent={(guard) => {
            if (resolvedMode === 'control-room') {
              setMarkingAbsent(guard);
            } else {
              attendance.quickAbsent(guard, fallbackSiteId, activeScan ?? null);
            }
          }}
          renderManageActions={(guard) => (
            <GuardRowManageActions
              guard={guard}
              features={features}
              busy={processing}
              onAssignSite={openAssignSite}
              onView={openView}
              onEdit={openEdit}
              onAssignSupervisor={(target) => openAssignSupervisor([target])}
              onStatus={openStatus}
              canPromote={canPromoteGuards}
              onPromote={openPromote}
            />
          )}
          hasFilters={listFilters.hasFilters}
          onResetFilters={() => {
            listFilters.reset();
            clearSelection();
          }}
        />
      </PageContainer>

      <CheckInDialog
        open={checkingIn !== null}
        onOpenChange={(open) => {
          if (!open) setCheckingIn(null);
        }}
        guard={checkingIn}
        sites={siteOptions}
        activeScan={activeScan ?? null}
        submitting={attendance.submitting}
        onSubmit={(submission) => {
          if (checkingIn) attendance.checkIn(checkingIn, submission);
          setCheckingIn(null);
        }}
      />

      <CheckOutDialog
        open={checkingOut !== null}
        onOpenChange={(open) => {
          if (!open) setCheckingOut(null);
        }}
        guard={checkingOut}
        submitting={attendance.submitting}
        onSubmit={(submission) => {
          if (checkingOut) attendance.checkOut(checkingOut, submission);
          setCheckingOut(null);
        }}
      />

      <MarkAbsentDialog
        open={markingAbsent !== null}
        guard={markingAbsent}
        standbyGuards={standbyGuards}
        submitting={attendance.submitting}
        onClose={() => setMarkingAbsent(null)}
        onSubmit={(submission) => {
          if (markingAbsent) attendance.quickAbsent(markingAbsent, null, null, submission);
          setMarkingAbsent(null);
        }}
      />

      <BulkCheckInDialog
        open={bulkCheckingIn}
        onOpenChange={setBulkCheckingIn}
        selectedCount={selectedIds.size}
        sites={siteOptions}
        activeScan={activeScan ?? null}
        submitting={attendance.submitting}
        onSubmit={(submission) => {
          attendance.bulkCheckIn(Array.from(selectedIds), submission);
          setBulkCheckingIn(false);
          clearSelection();
        }}
      />

      <BulkCheckOutDialog
        open={bulkCheckingOut}
        onOpenChange={setBulkCheckingOut}
        selectedCount={selectedIds.size}
        submitting={attendance.submitting}
        onSubmit={(submission) => {
          attendance.bulkCheckOut(Array.from(selectedIds), submission);
          setBulkCheckingOut(false);
          clearSelection();
        }}
      />

      <ImportGuardsDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        processing={attendance.importing}
        templateRoute={routes.importTemplate}
        onSubmit={(submission) => attendance.importGuards(submission, () => setImportOpen(false))}
      />

      <GuardManageDialogs
        request={request}
        mode={resolvedMode}
        routes={routes}
        options={{
          supervisors: supervisorOptions,
          leaders: leaderOptions,
          payrollGroups,
          canManagePayrollGroup,
          canUnassignSupervisor,
          clients: clientOptions,
          zones: zoneOptions,
          sites: siteOptions,
        }}
        handlers={{
          submitGuardForm,
          assignSupervisor: (targets, assigneeId) =>
            manage.assignSupervisor(
              targets.map((guard) => guard.id),
              assigneeId,
            ),
          unassignSupervisor: (targets) =>
            manage.unassignSupervisor(targets.map((guard) => guard.id), () => router.reload()),
          setStatus: (guard, action, reason) => manage.setStatus(guard, action, reason),
          bulkCover: attendance.bulkCover,
          requestEdit: openEdit,
          requestAssignSite: openAssignSite,
          assignSiteChanged: () => router.reload(),
        }}
        busy={attendance.submitting}
        processing={processing}
        onClose={closeManage}
      />

      <PromoteGuardModal
        open={promotingGuard !== null}
        guard={promotingGuard}
        zones={zoneOptions}
        positions={promotionPositions}
        routeName="admin.guards.promote"
        onClose={() => setPromotingGuard(null)}
        onSuccess={() => router.reload()}
      />

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} activeScan={activeScan ?? null} />
    </AuthenticatedLayout>
  );
}
