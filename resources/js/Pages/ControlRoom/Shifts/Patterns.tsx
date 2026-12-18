import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer } from '@/Components/ui/page-container';
import PageHeader from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import PatternSummaryStats from './components/PatternSummaryStats';
import PatternCard from './components/PatternCard';
import PatternFormDialog from './components/PatternFormDialog';
import MaterialiseDialog from './components/MaterialiseDialog';
import RelieverSiteSetup from './components/RelieverSiteSetup';
import ShiftTimesSetup from './components/ShiftTimesSetup';
import { patternRoutes } from './patternRoutes';
import { formatPatternDate, offDayLabel } from './patternDisplay';
import type { PageProps } from '@/types';
import type {
  PatternGuardOption,
  PatternServerFilters,
  PatternReliefBundle,
  PatternShiftTemplateOption,
  PatternSiteOption,
  PatternZoneOption,
  ShiftPatternRow,
} from './patternTypes';

const PATTERN_PAGE_SIZE = 25;
const STANDBY_PAGE_SIZE = 50;

/** The payload `ControlRoom\GuardShiftPatternController::index` renders this page with. */
interface PatternsIndexData {
  patterns?: ShiftPatternRow[];
  guards?: PatternGuardOption[];
  assignedGuardIds?: number[];
  relievers?: PatternGuardOption[];
  standbyGuards?: PatternGuardOption[];
  reliefBundles?: PatternReliefBundle[];
  shiftTemplates?: PatternShiftTemplateOption[];
  sites?: PatternSiteOption[];
  zones?: PatternZoneOption[];
  /** The weekday vocabulary, 0 = Sunday .. 6 = Saturday. */
  weekdays?: string[];
  filters?: PatternServerFilters;
  canManageSetup?: boolean;
  /** Which system builds the roster. Once it is the planner, guard posts and relief live there. */
  rosterEngine?: 'legacy' | 'planner';
}

type PatternsPageProps = PageProps & PatternsIndexData;

/** Today as `Y-m-d`, in local time - the window every date control opens on. */
function today(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().substring(0, 10);
}

/** Today plus a number of days, as `Y-m-d`. */
function todayPlus(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().substring(0, 10);
}

/**
 * The simple shift setup for permanent guards and site lists for relievers.
 *
 * Each permanent guard gets one shift time and one recurring weekly off day.
 * Relievers receive up to six sites, while standby guards are intentionally not
 * scheduled here.
 */
export default function Patterns() {
  const {
    patterns = [],
    guards = [],
    assignedGuardIds = [],
    relievers = [],
    standbyGuards = [],
    reliefBundles = [],
    shiftTemplates = [],
    sites = [],
    zones = [],
    filters = {},
    canManageSetup = false,
    rosterEngine = 'legacy',
    flash,
  } = usePage<PatternsPageProps>().props;

  const flashSuccess = flash?.success;

  const [zoneId, setZoneId] = useState<number | ''>(filters.zone_id ?? '');
  const [search, setSearch] = useState<string>(filters.search ?? '');
  const [patternPage, setPatternPage] = useState(1);
  const [standbySearch, setStandbySearch] = useState('');
  const [standbyPage, setStandbyPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPattern, setEditingPattern] = useState<ShiftPatternRow | null>(null);

  const [materialiseOpen, setMaterialiseOpen] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<ShiftPatternRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const patternLastPage = Math.max(1, Math.ceil(patterns.length / PATTERN_PAGE_SIZE));
  const currentPatternPage = Math.min(patternPage, patternLastPage);
  const visiblePatterns = patterns.slice(
    (currentPatternPage - 1) * PATTERN_PAGE_SIZE,
    currentPatternPage * PATTERN_PAGE_SIZE,
  );
  const normalizedStandbySearch = standbySearch.trim().toLocaleLowerCase();
  const filteredStandbyGuards = standbyGuards.filter((guard) =>
    `${guard.name} ${guard.employee_id ?? ''}`.toLocaleLowerCase().includes(normalizedStandbySearch),
  );
  const standbyLastPage = Math.max(1, Math.ceil(filteredStandbyGuards.length / STANDBY_PAGE_SIZE));
  const currentStandbyPage = Math.min(standbyPage, standbyLastPage);
  const visibleStandbyGuards = filteredStandbyGuards.slice(
    (currentStandbyPage - 1) * STANDBY_PAGE_SIZE,
    currentStandbyPage * STANDBY_PAGE_SIZE,
  );

  const applyFilters = () => {
    setPatternPage(1);
    const params: Record<string, string> = {};
    if (zoneId) params.zone_id = String(zoneId);
    if (search.trim() !== '') params.search = search.trim();
    router.get(patternRoutes.index(), params, { preserveScroll: true, preserveState: true, replace: true });
  };

  const resetFilters = () => {
    setZoneId('');
    setSearch('');
    setPatternPage(1);
    router.get(patternRoutes.index(), {}, { preserveScroll: true, preserveState: true, replace: true });
  };

  const openCreate = () => {
    setEditingPattern(null);
    setFormOpen(true);
  };

  const openEdit = (pattern: ShiftPatternRow) => {
    setEditingPattern(pattern);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    setDeleting(true);
    router.delete(patternRoutes.destroy(pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleting(false);
        setPendingDelete(null);
      },
    });
  };

  const hasFilters = zoneId !== '' || search.trim() !== '';

  return (
    <AuthenticatedLayout header="Shift Setup">
      <Head title="Shift Setup" />

      <PageContainer>
        <PageHeader
          title="Shift Setup"
          description="Set a shift time and weekly off day for each permanent guard, then assign a day or night shift time and up to six sites to each reliever."
          actions={
            <div className="flex flex-wrap gap-2">
              {canManageSetup && (
                <>
                  <Button type="button" variant="outline" onClick={() => setMaterialiseOpen(true)}>
                    <IconMapper name="CalendarCog" size={16} className="mr-2" />
                    Build roster now
                  </Button>
                  <Button type="button" onClick={openCreate}>
                    <IconMapper name="Plus" size={16} className="mr-2" />
                    Set guard schedule
                  </Button>
                </>
              )}
            </div>
          }
        />

        {flashSuccess && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
            <IconMapper name="CircleCheck" size={16} />
            {flashSuccess}
          </div>
        )}

        {rosterEngine === 'planner' && (
          <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
            The Roster Planner now builds the roster, so guard posts, off days and relief are managed there and cannot be changed on this page.
            Shift times below can still be edited.{' '}
            <a href={safeRoute('control-room.roster.planner.index')} className="font-medium underline">Open the Roster Planner</a>
          </div>
        )}

        <ShiftTimesSetup templates={shiftTemplates} canManage={canManageSetup} />

        <PatternSummaryStats patterns={patterns} />

        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Search guard</label>
                <div className="relative">
                  <IconMapper name="Search" size={16} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    className="w-full rounded-md border border-gray-200 bg-white p-2 pl-9 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                    placeholder="Guard name"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') applyFilters();
                    }}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Zone</label>
                <select
                  className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                  value={zoneId}
                  onChange={(event) => setZoneId(event.target.value ? Number(event.target.value) : '')}
                >
                  <option value="">All zones</option>
                  {zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-2">
                <Button type="button" onClick={applyFilters}>
                  <IconMapper name="Search" size={16} className="mr-2" />
                  Apply
                </Button>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-md bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
                  <IconMapper name="Repeat" size={20} className="text-coin-600 dark:text-coin-400" />
                  Permanent guard schedules
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {patterns.length} guard{patterns.length === 1 ? '' : 's'} scheduled
                  {hasFilters ? ' matching the current filters' : ''}
                </p>
              </div>
              {canManageSetup && (
                <Button type="button" onClick={openCreate} className="text-sm">
                  <IconMapper name="Plus" size={14} className="mr-1.5" />
                  Set schedule
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {visiblePatterns.map((pattern) => (
                <PatternCard
                  key={pattern.id}
                  pattern={pattern}
                  offDayLabel={offDayLabel(pattern.default_off_day)}
                  canManage={canManageSetup}
                  onEdit={openEdit}
                  onDelete={setPendingDelete}
                />
              ))}
            </div>

            <Pagination
              currentPage={currentPatternPage}
              lastPage={patternLastPage}
              total={patterns.length}
              perPage={PATTERN_PAGE_SIZE}
              onPageChange={setPatternPage}
            />

            {patterns.length === 0 && (
              <EmptyState
                variant="card"
                title={hasFilters ? 'No guards match these filters' : 'No guard schedules yet'}
                description={
                  hasFilters
                    ? 'Clear the filters to see every pattern.'
                    : canManageSetup
                      ? 'Set a guard\u2019s first pattern and the roster will build itself from it.'
                      : 'No guard schedules match this list yet.'
                }
                icon={<IconMapper name="Repeat" size={28} />}
                action={
                  hasFilters ? (
                    <Button type="button" variant="outline" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : canManageSetup ? (
                    <Button type="button" onClick={openCreate}>
                      <IconMapper name="Plus" size={16} className="mr-2" />
                      Set schedule
                    </Button>
                  ) : null
                }
              />
            )}
          </CardContent>
        </Card>
      {canManageSetup && <PatternFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPattern(null);
        }}
        pattern={editingPattern}
        guards={guards}
        assignedGuardIds={assignedGuardIds}
        shiftTemplates={shiftTemplates}
      />}

      <RelieverSiteSetup
        relievers={relievers}
        sites={sites}
        bundles={reliefBundles}
        shiftTemplates={shiftTemplates}
        canManage={canManageSetup}
      />

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Standby guards</h2>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
            Standby guards have no standing shift. Assign them when covering an absence or filling a permanent posting.
          </p>
          {standbyGuards.length > 0 && (
            <div className="mb-3">
              <label htmlFor="standby-guard-search" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Find standby guard
              </label>
              <input
                id="standby-guard-search"
                type="search"
                value={standbySearch}
                onChange={(event) => {
                  setStandbySearch(event.target.value);
                  setStandbyPage(1);
                }}
                placeholder="Search by name or employee ID"
                className="w-full rounded-md border border-gray-200 bg-white p-2 text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
                {filteredStandbyGuards.length} of {standbyGuards.length} active standby guards
              </p>
            </div>
          )}
          {visibleStandbyGuards.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {visibleStandbyGuards.map((guard) => (
                <span
                  key={guard.id}
                  className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200"
                >
                  {guard.name}
                </span>
              ))}
            </div>
          ) : standbyGuards.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No active standby guards.</p>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No standby guards match your search.</p>
          )}
          <Pagination
            currentPage={currentStandbyPage}
            lastPage={standbyLastPage}
            total={filteredStandbyGuards.length}
            perPage={STANDBY_PAGE_SIZE}
            onPageChange={setStandbyPage}
          />
        </CardContent>
      </Card>
      {canManageSetup && <MaterialiseDialog
        open={materialiseOpen}
        onClose={() => setMaterialiseOpen(false)}
        zones={zones}
        defaultFrom={today()}
        defaultTo={todayPlus(13)}
      />}

      {canManageSetup && <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(next) => {
          if (!next) setPendingDelete(null);
        }}
        title={`Remove the pattern for "${pendingDelete?.guard_name ?? 'this guard'}"?`}
        description={
          pendingDelete
            ? `The pattern starting ${formatPatternDate(pendingDelete.effective_from)} will be removed. Shifts already on the roster are not deleted.`
            : ''
        }
        confirmLabel="Remove pattern"
        processing={deleting}
        onConfirm={confirmDelete}
      />}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
