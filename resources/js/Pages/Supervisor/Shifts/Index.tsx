import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import ShiftCard from '@/Components/Supervisor/ShiftCard';
import ShiftFilterBar from '@/Components/Supervisor/ShiftFilterBar';
import ShiftFormModal from '@/Components/Supervisor/ShiftFormModal';
import ShiftCancelDialog from '@/Components/Supervisor/ShiftCancelDialog';
import type { ShiftFormInitial } from '@/Components/ShiftForm';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { ShiftFilters, ShiftRow, ShiftsIndexPageProps } from '@/types/supervisor';
import { showConfirm } from '@/Components/ui/dialog-service';


type PagePropsWithShifts = PageProps & ShiftsIndexPageProps;

/** Strip empty filter values so the query string only carries real filters. */
function toQuery(filters: ShiftFilters): Record<string, string | number> {
  const query: Record<string, string | number> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      query[key] = value as string | number;
    }
  });

  return query;
}

/** `2026-09-16` for a Date, so it can be compared with the server's dates. */
function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The Monday-to-Sunday range around a reference date, matching the server's
 * `startOfWeek()`/`endOfWeek()` (Carbon's week starts on Monday).
 */
function currentWeekRange(reference: Date = new Date()): { from: string; to: string } {
  const start = new Date(reference);
  const offsetFromMonday = (start.getDay() + 6) % 7;

  start.setDate(start.getDate() - offsetFromMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  return { from: toDateString(start), to: toDateString(end) };
}

/** The list row reshaped into what the edit dialog's form expects. */
function toFormInitial(shift: ShiftRow): ShiftFormInitial {
  return {
    id: shift.id,
    guard_id: shift.guard?.id ?? null,
    client_site_id: shift.site?.id ?? null,
    date: shift.date,
    start_time: shift.start_time,
    end_time: shift.end_time,
    shift_type: shift.shift_type,
    status: shift.status,
    instructions: shift.instructions ?? null,
    notes: shift.notes ?? null,
  };
}

/**
 * The supervisor shift manager (Supervisor Improvement Plan, Phase 5.1).
 *
 * Scheduling, editing, starting, ending, cancelling and deleting all live here.
 * Which of those a given row offers is decided by the controller - this page
 * only ever renders the actions the server has already said are possible.
 */
export default function ShiftsIndex() {
  const { auth, shifts, stats, filters, guards, sites, shiftMeta } = usePage<PagePropsWithShifts>().props;

  const [formOpen, setFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftFormInitial | null>(null);
  const [cancellingShift, setCancellingShift] = useState<ShiftRow | null>(null);
  const [busyShiftId, setBusyShiftId] = useState<number | null>(null);

  const indexUrl = safeRoute('supervisor.shifts.index');
  const activeFilters = useMemo(() => toQuery(filters), [filters]);
  const hasFilters = Object.keys(activeFilters).length > 0;

  const typeLabels = useMemo(() => {
    const map = new Map<string, string>();

    shiftMeta.types.forEach((type) => map.set(type.value, type.label));

    return map;
  }, [shiftMeta.types]);

  const typeLabel = (shiftType: string) => typeLabels.get(shiftType) ?? shiftType;

  const applyFilters = (next: ShiftFilters) => {
    router.get(indexUrl, toQuery(next), { preserveState: true, preserveScroll: true });
  };

  const resetFilters = () => {
    router.get(indexUrl, {}, { preserveState: true, preserveScroll: true });
  };

  const applyDateRange = (range: { from: string; to: string }) => {
    router.get(
      indexUrl,
      { ...activeFilters, date: '', from: range.from, to: range.to },
      { preserveState: true, preserveScroll: true },
    );
  };

  const openCreate = () => {
    setEditingShift(null);
    setFormOpen(true);
  };

  const openEdit = (shift: ShiftRow) => {
    setEditingShift(toFormInitial(shift));
    setFormOpen(true);
  };

  const runLifecycleAction = (shift: ShiftRow, action: 'start' | 'end') => {
    setBusyShiftId(shift.id);

    router.post(
      safeRoute(`supervisor.shifts.${action}`, { shift: shift.id }),
      {},
      {
        preserveScroll: true,
        preserveState: true,
        onFinish: () => setBusyShiftId(null),
      },
    );
  };

  const deleteShift = async (shift: ShiftRow) => {
    const confirmed = await showConfirm(`Delete the ${shift.date ?? ''} shift for ${shift.guard?.name ?? 'this guard'}? This cannot be undone.`);

    if (!confirmed) {
      return;
    }

    setBusyShiftId(shift.id);

    router.delete(safeRoute('supervisor.shifts.destroy', { shift: shift.id }), {
      preserveScroll: true,
      preserveState: true,
      onFinish: () => setBusyShiftId(null),
    });
  };

  return (
    <AuthenticatedLayout header="Shifts" user={auth.user}>
      <Head title="Shifts" />

      <PageContainer>
        <PageHeader
          title="Shifts"
          description="Schedule and run shifts for the guards assigned to you."
          actions={
            <Button onClick={openCreate}>
              <IconMapper name="Plus" size={16} className="mr-2" />
              Schedule a shift
            </Button>
          }
        />

        <StatGrid columns={6}>
          <StatCard
            icon={<IconMapper name="Calendar" size={20} />}
            title="Today"
            value={stats.today}
            subtitle="Shifts dated today"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CalendarRange" size={20} />}
            title="This week"
            value={stats.this_week}
            subtitle="Current week"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="Clock" size={20} />}
            title="Scheduled"
            value={stats.scheduled}
            subtitle="Not started yet"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="Play" size={20} />}
            title="In progress"
            value={stats.in_progress}
            subtitle="On shift now"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle2" size={20} />}
            title="Completed"
            value={stats.completed}
            subtitle="Closed out"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="XCircle" size={20} />}
            title="Cancelled"
            value={stats.cancelled}
            subtitle="Called off"
            color="rose"
          />
        </StatGrid>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Quick range:</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => applyDateRange({ from: toDateString(new Date()), to: toDateString(new Date()) })}
          >
            <IconMapper name="Calendar" size={14} className="mr-1.5" />
            Today
          </Button>
          <Button size="sm" variant="outline" onClick={() => applyDateRange(currentWeekRange())}>
            <IconMapper name="CalendarRange" size={14} className="mr-1.5" />
            This week
          </Button>
          <Button size="sm" variant="ghost" onClick={resetFilters}>
            <IconMapper name="RefreshCw" size={14} className="mr-1.5" />
            Clear
          </Button>
        </div>

        <ShiftFilterBar
          filters={filters}
          guards={guards}
          sites={sites}
          statuses={shiftMeta.statuses}
          onApply={applyFilters}
          onReset={resetFilters}
        />

        <Card>
          <CardContent>
            {shifts.data.length === 0 ? (
              <EmptyState
                title={hasFilters ? 'No shifts match these filters' : 'No shifts scheduled yet'}
                description={
                  hasFilters
                    ? 'Try widening the date range or clearing a filter.'
                    : 'Shifts you schedule for your guards appear here, with start, end and cancel actions.'
                }
                icon={<IconMapper name="CalendarClock" size={28} />}
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button onClick={openCreate}>
                      <IconMapper name="Plus" size={16} className="mr-2" />
                      Schedule a shift
                    </Button>
                  )
                }
              />
            ) : (
              <ul className="space-y-3">
                {shifts.data.map((shift: ShiftRow) => (
                  <ShiftCard
                    key={shift.id}
                    shift={shift}
                    typeLabel={typeLabel}
                    busy={busyShiftId === shift.id}
                    onEdit={openEdit}
                    onStart={(row) => runLifecycleAction(row, 'start')}
                    onEnd={(row) => runLifecycleAction(row, 'end')}
                    onCancel={setCancellingShift}
                    onDelete={deleteShift}
                  />
                ))}
              </ul>
            )}
          </CardContent>

          {shifts.data.length > 0 ? (
            <Pagination
              currentPage={shifts.current_page}
              lastPage={shifts.last_page}
              total={shifts.total}
              perPage={shifts.per_page}
              from={shifts.from ?? undefined}
              to={shifts.to ?? undefined}
              baseUrl={indexUrl}
              filters={activeFilters}
            />
          ) : null}
        </Card>
      </PageContainer>

      <ShiftFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        shift={editingShift}
        guards={guards}
        sites={sites}
        shiftTypes={shiftMeta.types}
      />

      <ShiftCancelDialog
        open={cancellingShift !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancellingShift(null);
          }
        }}
        shift={cancellingShift}
      />
    </AuthenticatedLayout>
  );
}
