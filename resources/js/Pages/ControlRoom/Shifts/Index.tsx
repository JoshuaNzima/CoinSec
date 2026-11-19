import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import PageHeader from '@/Components/ui/page-header';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import type { PageProps } from '@/types';
import type {
  GuardShiftRow,
  Paginated,
  ShiftGuardOption,
  ShiftServerFilters,
  ShiftSiteOption,
  ShiftSupervisorOption,
  ShiftTemplateRow,
  ShiftZoneOption,
} from '../types';
import { useShiftFilters } from './useShiftFilters';
import { patternRoutes } from './patternRoutes';
import ShiftSummaryStats from './components/ShiftSummaryStats';
import ShiftFiltersCard from './components/ShiftFiltersCard';
import ShiftTemplateCard from './components/ShiftTemplateCard';
import ShiftTemplateFormDialog from './components/ShiftTemplateFormDialog';
import ShiftTemplateViewDialog from './components/ShiftTemplateViewDialog';
import GuardShiftListItem from './components/GuardShiftListItem';
import GuardShiftViewDialog from './components/GuardShiftViewDialog';
import GuardShiftEditDialog from './components/GuardShiftEditDialog';
import GuardShiftCancelDialog from './components/GuardShiftCancelDialog';
import GuardShiftBulkDialog from './components/GuardShiftBulkDialog';

/** The payload `ControlRoom\ShiftController::index` renders this page with. */
interface ShiftsIndexData {
  guardShifts?: Paginated<GuardShiftRow>;
  scheduleShifts?: Paginated<ShiftTemplateRow>;
  supervisors?: ShiftSupervisorOption[];
  guards?: ShiftGuardOption[];
  sites?: ShiftSiteOption[];
  zones?: ShiftZoneOption[];
  filters?: ShiftServerFilters;
}

type ShiftsIndexProps = PageProps & ShiftsIndexData;

/** Which shift template, if any, the create/edit dialog is open on. */
interface TemplateDialogState {
  open: boolean;
  /** The template being edited, or null to create a new one. */
  template: ShiftTemplateRow | null;
}

const CLOSED_TEMPLATE_FORM: TemplateDialogState = { open: false, template: null };

/**
 * Shift Management.
 *
 * This page owns exactly one thing: the shift templates - the reusable "06:00
 * to 18:00, four guards" definitions. The days a guard actually works are no
 * longer set here: a guard's standing pattern does that on the Patterns page,
 * and `GuardShiftScheduler` materialises the roster from it. So the page keeps
 * templates front and centre, keeps the materialised shifts as a read-and-adjust
 * list (a shift can still be reassigned or cancelled here), and sends the
 * operator to Patterns for everything that sets the schedule itself.
 *
 * It is a shell: the stats row, the filter bar, each card and each dialog is its
 * own module under `components/`, and this file only holds the state that ties
 * them together - which template or shift a dialog is open on, and which rows are
 * selected. That is what took the page from 2 099 lines to a screen you can read
 * in one go.
 */
export default function ShiftsIndex() {
  const {
    guardShifts,
    scheduleShifts,
    supervisors = [],
    guards = [],
    sites = [],
    zones = [],
    filters = {},
    flash,
  } = usePage<ShiftsIndexProps>().props;

  const flashSuccess = flash?.success;

  const shiftFilters = useShiftFilters(filters);
  const { state: filterState, setFilter, apply, reset, clear } = shiftFilters;

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [templateForm, setTemplateForm] = useState<TemplateDialogState>(CLOSED_TEMPLATE_FORM);
  const [viewTemplateId, setViewTemplateId] = useState<number | null>(null);

  const [selectedShiftIds, setSelectedShiftIds] = useState<Record<number, boolean>>({});
  const [viewShift, setViewShift] = useState<GuardShiftRow | null>(null);
  const [editShift, setEditShift] = useState<GuardShiftRow | null>(null);
  const [cancelShift, setCancelShift] = useState<GuardShiftRow | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const guardShiftsOnPage = guardShifts?.data ?? [];
  const templatesOnPage = scheduleShifts?.data ?? [];

  const selectedShiftIdList = useMemo(
    () =>
      Object.entries(selectedShiftIds)
        .filter(([, isSelected]) => isSelected)
        .map(([id]) => Number(id)),
    [selectedShiftIds],
  );

  // Deep links from the controller (`create_shift`, `edit_shift`, `view_shift`)
  // open the matching dialog, then the query string is cleared in place so a
  // refresh does not reopen it.
  useEffect(() => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const createId = params.get('create_shift');
    const editId = params.get('edit_shift');
    const viewId = params.get('view_shift');
    const shouldClean = Boolean(createId || editId || viewId);

    if (createId) {
      setTemplateForm({ open: true, template: null });
    }

    if (editId) {
      const id = Number(editId);
      const template = templatesOnPage.find((row) => Number(row.id) === id);
      if (template) setTemplateForm({ open: true, template });
    }

    if (viewId) {
      const id = Number(viewId);
      if (id) setViewTemplateId(id);
    }

    if (shouldClean) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('create_shift');
        url.searchParams.delete('edit_shift');
        url.searchParams.delete('view_shift');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // A blocked history API only costs us a stray query string.
      }
    }
    // Mount-only: the deep link is read once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleShiftSelection = useCallback((shiftId: number) => {
    setSelectedShiftIds((previous) => ({ ...previous, [shiftId]: !previous[shiftId] }));
  }, []);

  const clearShiftSelection = useCallback(() => setSelectedShiftIds({}), []);

  const refreshRoster = useCallback(() => router.reload(), []);

  const openTemplateView = useCallback((templateId: number) => setViewTemplateId(templateId), []);

  const openTemplateEdit = useCallback(
    (template: ShiftTemplateRow) => setTemplateForm({ open: true, template }),
    [],
  );

  return (
    <AuthenticatedLayout header="Shift Management">
      <Head title="Shift Management" />

      <div className="space-y-4">
        <PageHeader
          title="Shift Management"
          description="Shift templates are the reusable definitions a roster is built from. A guard's standing pattern - not this page - decides the days they work."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href={patternRoutes.index()}>
                  <IconMapper name="Repeat" size={16} className="mr-2" />
                  Shift Patterns
                </Link>
              </Button>
              <Button type="button" onClick={() => setTemplateForm({ open: true, template: null })}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New template
              </Button>
            </div>
          }
        />

        {flashSuccess && (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300">
            <IconMapper name="CircleCheck" size={16} />
            {flashSuccess}
          </div>
        )}

        <ShiftSummaryStats
          templateCount={scheduleShifts?.total ?? templatesOnPage.length}
          scheduledCount={guardShifts?.total ?? guardShiftsOnPage.length}
          selectedCount={selectedShiftIdList.length}
          supervisorCount={supervisors.length}
        />

        <Card className="border-coin-200 bg-coin-50/60 dark:border-coin-900/40 dark:bg-coin-950/20">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <IconMapper name="Repeat" size={20} className="mt-0.5 shrink-0 text-coin-700 dark:text-coin-300" />
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Setting the schedule has moved to Shift Patterns
                </p>
                <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">
                  Set each guard's standing pattern once and the roster builds itself. Building a roster there is what
                  writes the guard shifts listed below.
                </p>
              </div>
            </div>
            <Button asChild className="shrink-0">
              <Link href={patternRoutes.index()}>
                <IconMapper name="Repeat" size={16} className="mr-2" />
                Open Shift Patterns
              </Link>
            </Button>
          </CardContent>
        </Card>

        <ShiftFiltersCard
          state={filterState}
          zones={zones}
          supervisors={supervisors}
          sites={sites}
          mobileOpen={mobileFiltersOpen}
          onToggleMobile={() => setMobileFiltersOpen((open) => !open)}
          onSet={setFilter}
          onApply={apply}
          onReset={reset}
          onClear={clear}
        />

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
                  <IconMapper name="Calendar" size={20} className="text-coin-600 dark:text-coin-400" />
                  Guard shifts (roster)
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {selectedShiftIdList.length > 0
                    ? `${selectedShiftIdList.length} of ${guardShiftsOnPage.length} shift${
                        guardShiftsOnPage.length === 1 ? '' : 's'
                      } selected`
                    : `${guardShifts?.total ?? guardShiftsOnPage.length} materialised shift${
                        (guardShifts?.total ?? guardShiftsOnPage.length) === 1 ? '' : 's'
                      }`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setBulkOpen(true)}
                  disabled={selectedShiftIdList.length === 0}
                >
                  <IconMapper name="Layers" size={14} className="mr-1.5" />
                  Bulk actions
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={clearShiftSelection}
                  disabled={selectedShiftIdList.length === 0}
                >
                  Clear selection
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {guardShiftsOnPage.map((shift) => (
                <GuardShiftListItem
                  key={shift.id}
                  shift={shift}
                  isSelected={Boolean(selectedShiftIds[shift.id])}
                  isLoading={false}
                  onToggleSelect={toggleShiftSelection}
                  onView={(id) => setViewShift(guardShiftsOnPage.find((row) => row.id === id) ?? null)}
                  onEdit={(shift) => setEditShift(shift)}
                  onCancel={(shift) => setCancelShift(shift)}
                />
              ))}
            </div>

            {guardShiftsOnPage.length === 0 && (
              <EmptyState
                variant="card"
                title="No guard shifts yet"
                description="Build a roster from the standing patterns and the materialised shifts will appear here."
                icon={<IconMapper name="Calendar" size={28} />}
                action={
                  <Button asChild>
                    <Link href={patternRoutes.index()}>
                      <IconMapper name="Repeat" size={16} className="mr-2" />
                      Build the roster
                    </Link>
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
                  <IconMapper name="ClipboardList" size={20} className="text-coin-600 dark:text-coin-400" />
                  Shift templates
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {scheduleShifts?.total ?? templatesOnPage.length} template
                  {(scheduleShifts?.total ?? templatesOnPage.length) === 1 ? '' : 's'} available
                </p>
              </div>
              <Button type="button" onClick={() => setTemplateForm({ open: true, template: null })} className="text-sm">
                <IconMapper name="Plus" size={14} className="mr-1.5" />
                New template
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templatesOnPage.map((template) => (
                <ShiftTemplateCard
                  key={template.id}
                  template={template}
                  isLoading={false}
                  onView={openTemplateView}
                  onEdit={openTemplateEdit}
                />
              ))}
            </div>

            {templatesOnPage.length === 0 && (
              <EmptyState
                variant="card"
                title="No shift templates yet"
                description="A shift template is the reusable definition - its hours and how many guards it needs - that a standing pattern is built from."
                icon={<IconMapper name="ClipboardList" size={28} />}
                action={
                  <Button type="button" onClick={() => setTemplateForm({ open: true, template: null })}>
                    <IconMapper name="Plus" size={16} className="mr-2" />
                    New template
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>

      <ShiftTemplateFormDialog
        open={templateForm.open}
        onClose={() => setTemplateForm(CLOSED_TEMPLATE_FORM)}
        template={templateForm.template}
        supervisors={supervisors}
        sites={sites}
      />

      <ShiftTemplateViewDialog
        open={viewTemplateId !== null}
        onClose={() => setViewTemplateId(null)}
        templateId={viewTemplateId}
      />

      <GuardShiftViewDialog open={viewShift !== null} onClose={() => setViewShift(null)} shift={viewShift} />

      <GuardShiftEditDialog
        open={editShift !== null}
        onClose={() => setEditShift(null)}
        shift={editShift}
        guards={guards}
        sites={sites}
        onSaved={() => {
          setEditShift(null);
          refreshRoster();
        }}
      />

      <GuardShiftCancelDialog
        open={cancelShift !== null}
        onClose={() => setCancelShift(null)}
        shift={cancelShift}
        onSaved={() => {
          setCancelShift(null);
          refreshRoster();
        }}
      />

      <GuardShiftBulkDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        shiftIds={selectedShiftIdList}
        guards={guards}
        sites={sites}
        onSaved={() => {
          setBulkOpen(false);
          clearShiftSelection();
          refreshRoster();
        }}
      />
    </AuthenticatedLayout>
  );
}
