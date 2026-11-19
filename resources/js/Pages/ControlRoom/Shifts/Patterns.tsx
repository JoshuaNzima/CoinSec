import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import PageHeader from '@/Components/ui/page-header';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import PatternSummaryStats from './components/PatternSummaryStats';
import PatternCard from './components/PatternCard';
import PatternFormDialog from './components/PatternFormDialog';
import AvailabilityPreview from './components/AvailabilityPreview';
import MaterialiseDialog from './components/MaterialiseDialog';
import { patternRoutes } from './patternRoutes';
import { formatPatternDate, offDayLabel, rotaTemplateLabel } from './patternDisplay';
import type { PageProps } from '@/types';
import type {
  PatternGuardOption,
  PatternRotaTemplateOption,
  PatternServerFilters,
  PatternShiftTemplateOption,
  PatternSiteOption,
  PatternZoneOption,
  ShiftPatternRow,
} from './patternTypes';

/** The payload `ControlRoom\GuardShiftPatternController::index` renders this page with. */
interface PatternsIndexData {
  patterns?: ShiftPatternRow[];
  guards?: PatternGuardOption[];
  shiftTemplates?: PatternShiftTemplateOption[];
  sites?: PatternSiteOption[];
  zones?: PatternZoneOption[];
  rotaTemplates?: PatternRotaTemplateOption[];
  /** The weekday vocabulary, 0 = Sunday .. 6 = Saturday. */
  weekdays?: string[];
  /** The shift-type vocabulary. */
  shiftTypes?: string[];
  filters?: PatternServerFilters;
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
 * The standing shift patterns the roster builds itself from.
 *
 * This is the page the weekly roster chore moved to. An operator sets each
 * guard's pattern once - which shift template, which site, from when - and the
 * roster materialises from it (see `GuardShiftScheduler`). The page therefore
 * does three things and no more: it lists the patterns, it lets one be set or
 * edited, the guard's recurring weekly off day can be set in the same form,
 * and it previews the availability each pattern is read against. The
 * `RotaResolver` remains the source of truth, so the page and the scheduler
 * cannot disagree.
 */
export default function Patterns() {
  const {
    patterns = [],
    guards = [],
    shiftTemplates = [],
    sites = [],
    zones = [],
    rotaTemplates = [],
    shiftTypes = [],
    filters = {},
    flash,
  } = usePage<PatternsPageProps>().props;

  const flashSuccess = flash?.success;

  const [zoneId, setZoneId] = useState<number | ''>(filters.zone_id ?? '');
  const [search, setSearch] = useState<string>(filters.search ?? '');

  const [formOpen, setFormOpen] = useState(false);
  const [editingPattern, setEditingPattern] = useState<ShiftPatternRow | null>(null);

  const [materialiseOpen, setMaterialiseOpen] = useState(false);

  const [pendingDelete, setPendingDelete] = useState<ShiftPatternRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [previewGuardId, setPreviewGuardId] = useState<number | null>(null);
  const [previewStart, setPreviewStart] = useState<string>(today());
  const [previewEnd, setPreviewEnd] = useState<string>(todayPlus(13));

  const rotaNamesById = useMemo(() => {
    const map: Record<number, string> = {};
    rotaTemplates.forEach((template) => {
      map[template.id] = template.name;
    });
    return map;
  }, [rotaTemplates]);

  const guardNamesById = useMemo(() => {
    const map: Record<number, string> = {};
    guards.forEach((guard) => {
      map[guard.id] = guard.name;
    });
    return map;
  }, [guards]);

  const applyFilters = () => {
    const params: Record<string, string> = {};
    if (zoneId) params.zone_id = String(zoneId);
    if (search.trim() !== '') params.search = search.trim();
    router.get(patternRoutes.index(), params, { preserveScroll: true, preserveState: true, replace: true });
  };

  const resetFilters = () => {
    setZoneId('');
    setSearch('');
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

  const previewPattern = (pattern: ShiftPatternRow) => {
    if (previewGuardId === pattern.guard_id) {
      setPreviewGuardId(null);
      return;
    }
    setPreviewGuardId(pattern.guard_id);
    setPreviewStart(pattern.effective_from?.substring(0, 10) || today());
    setPreviewEnd(todayPlus(13));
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
    <AuthenticatedLayout header="Shift Patterns">
      <Head title="Shift Patterns" />

      <div className="space-y-4">
        <PageHeader
          title="Shift Patterns"
          description="Set each guard's standing shift once; the roster materialises itself from it."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => setMaterialiseOpen(true)}>
                <IconMapper name="CalendarCog" size={16} className="mr-2" />
                Build Roster
              </Button>
              <Button type="button" onClick={openCreate}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New Pattern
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

        {previewGuardId !== null && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Preview from</label>
                <input
                  type="date"
                  className="rounded-md border border-gray-200 bg-white p-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                  value={previewStart}
                  onChange={(event) => setPreviewStart(event.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">to</label>
                <input
                  type="date"
                  className="rounded-md border border-gray-200 bg-white p-1.5 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                  value={previewEnd}
                  onChange={(event) => setPreviewEnd(event.target.value)}
                />
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Previewing {guardNamesById[previewGuardId] ?? `Guard #${previewGuardId}`}
              </span>
            </div>
            <AvailabilityPreview
              guardIds={[previewGuardId]}
              guardNames={guardNamesById}
              start={previewStart}
              end={previewEnd}
              onClose={() => setPreviewGuardId(null)}
            />
          </div>
        )}

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
                  <IconMapper name="Repeat" size={20} className="text-coin-600 dark:text-coin-400" />
                  Standing Patterns
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {patterns.length} pattern{patterns.length === 1 ? '' : 's'}
                  {hasFilters ? ' matching the current filters' : ''}
                </p>
              </div>
              <Button type="button" onClick={openCreate} className="text-sm">
                <IconMapper name="Plus" size={14} className="mr-1.5" />
                New Pattern
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2">
              {patterns.map((pattern) => (
                <PatternCard
                  key={pattern.id}
                  pattern={pattern}
                  rotaLabel={rotaTemplateLabel(pattern.rota_template_id, rotaNamesById)}
                  offDayLabel={offDayLabel(pattern.default_off_day)}
                  isPreviewing={previewGuardId === pattern.guard_id}
                  onPreview={previewPattern}
                  onEdit={openEdit}
                  onDelete={setPendingDelete}
                />
              ))}
            </div>

            {patterns.length === 0 && (
              <EmptyState
                variant="card"
                title={hasFilters ? 'No patterns match these filters' : 'No shift patterns yet'}
                description={
                  hasFilters
                    ? 'Clear the filters to see every pattern.'
                    : 'Set a guard\u2019s first pattern and the roster will build itself from it.'
                }
                icon={<IconMapper name="Repeat" size={28} />}
                action={
                  hasFilters ? (
                    <Button type="button" variant="outline" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button type="button" onClick={openCreate}>
                      <IconMapper name="Plus" size={16} className="mr-2" />
                      New Pattern
                    </Button>
                  )
                }
              />
            )}
          </CardContent>
        </Card>
      </div>

      <PatternFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingPattern(null);
        }}
        pattern={editingPattern}
        guards={guards}
        shiftTemplates={shiftTemplates}
        sites={sites}
        rotaTemplates={rotaTemplates}
        shiftTypes={shiftTypes}
      />

      <MaterialiseDialog
        open={materialiseOpen}
        onClose={() => setMaterialiseOpen(false)}
        zones={zones}
        defaultFrom={today()}
        defaultTo={todayPlus(13)}
      />

      <ConfirmDialog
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
      />
    </AuthenticatedLayout>
  );
}
