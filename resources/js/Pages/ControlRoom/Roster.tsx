import React, { useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import QuickEntryDialog from '@/Components/Roster/quickEntry/QuickEntryDialog';
import { rosterRoutes } from '@/Components/Roster/rosterRoutes';
import { patternRoutes } from './Shifts/patternRoutes';
import RosterStatsGrid from './Roster/components/RosterStatsGrid';
import RosterCalendarCard from './Roster/components/RosterCalendarCard';
import RosterWeeklyPlannerCard from './Roster/components/RosterWeeklyPlannerCard';
import RosterShiftTemplatesCard from './Roster/components/RosterShiftTemplatesCard';
import RosterToolsCard from './Roster/components/RosterToolsCard';
import AddOffDayDialog from './Roster/components/AddOffDayDialog';
import EditOffDayDialog from './Roster/components/EditOffDayDialog';
import DayEventsDialog from './Roster/components/DayEventsDialog';
import { useRosterEvents } from './Roster/useRosterEvents';
import { rosterEventsForDay, rosterStats } from './Roster/rosterDisplay';
import type { RosterEvent, RosterIndexPageProps } from './Roster/rosterTypes';

// ===================================================================
// Roster management (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is a shell. It reads its four props through a typed
// `usePage<RosterIndexPageProps>()` (core 1.1, no cast), hands the calendar to
// one hook, derives its KPI figures once, and composes one component per
// concern.
//
// What the old 873-line body did instead, and why each is gone:
//
//  1. It read its props through an unchecked cast; `RosterController::index`'s
//     four props are now
//     declared in `Roster/rosterTypes.ts`.
//  2. It declared `AddOffDayModal`, `EditOffDayModal` and `DayEventsModal` below
//     the page's default export in this same file, all three on the legacy
//     `@/Components/Modal` shell rather than the shared `Dialog` (design contract
//     7.2.1, banned 8.14). They are `Roster/components/*Dialog.tsx` now.
//  3. Its seven named-route lookups - the events feed, two page jumps, three
//     off-day writes and the attendance link - resolved through `safeRoute()` in
//     `Components/Roster/rosterRoutes.ts` (core 5.1, contract 8.11).
//  4. It formatted dates with `toISOString().slice(0, 10)`, which is UTC: every
//     cell was labelled with the neighbouring day for viewers away from
//     Greenwich. `Roster/rosterDisplay.ts` formats locally.
//  5. It built its own hero banner and its own `grid-cols-5` KPI row instead of
//     opening with `PageContainer` + `PageHeader` and a `StatGrid` (contract
//     2.1-2.3, standard S2) - the double-gutter the contract exists to remove.
//
// The one behaviour change beyond the split: the ``?show_add=1`` query the
// controller no longer redirects with is dropped, because the page has always
// been reachable and the create dialog has a button.
// ===================================================================

export default function RosterIndex() {
  const { auth, guards, sites, shifts, initial_month } = usePage<RosterIndexPageProps>().props;

  const events = useRosterEvents(initial_month);
  const stats = useMemo(
    () => rosterStats(guards, sites, shifts, [...events.eventsByDay.values()].flat()),
    [events.eventsByDay, guards, shifts, sites],
  );

  const [addOffDayOpen, setAddOffDayOpen] = useState(false);
  const [manualEntryOpen, setManualEntryOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [dayEventsOpen, setDayEventsOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<RosterEvent | null>(null);
  const [editOffDayOpen, setEditOffDayOpen] = useState(false);

  const openDay = (day: Date) => {
    setSelectedDay(day);
    setDayEventsOpen(true);
  };

  const closeDay = () => {
    setDayEventsOpen(false);
    setSelectedDay(null);
  };

  /** Edit an off-day, or show the selected shift/holiday in its day's dialog. */
  const selectCalendarEvent = (event: RosterEvent) => {
    if (event.type === 'off_day') {
      setDayEventsOpen(false);
      setSelectedEvent(event);
      setEditOffDayOpen(true);
      return;
    }

    const [year, month, day] = event.date.split('-').map(Number);
    setSelectedDay(new Date(year, month - 1, day));
    setDayEventsOpen(true);
  };

  const closeOffDayEditor = () => {
    setEditOffDayOpen(false);
    setSelectedEvent(null);
  };

  const openWeeklyPlanner = () => router.visit(rosterRoutes.weekly());
  const openShiftSetup = () => router.visit(patternRoutes.index());
  const openAttendance = () => router.visit(rosterRoutes.attendanceIndex());

  return (
    <AuthenticatedLayout header="Roster Management" user={auth.user}>
      <Head title="Roster Management" />

      <PageContainer>
        <PageHeader
          title="Roster Management"
          description="Review the roster. Set permanent shifts, weekly off-days, and reliever sites in Shift Setup."
          actions={
            <>
              <Button type="button" variant="outline" onClick={openShiftSetup} className="gap-1">
                <IconMapper name="Clock" size={16} />
                Shift setup
              </Button>
              <Button type="button" onClick={() => setAddOffDayOpen(true)} className="gap-1">
                <IconMapper name="Plus" size={16} />
                Off day
              </Button>
              <Button type="button" variant="outline" onClick={() => setManualEntryOpen(true)} className="gap-1">
                <IconMapper name="Zap" size={16} />
                Quick entry
              </Button>
            </>
          }
        />

        <RosterStatsGrid stats={stats} />

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
          <RosterCalendarCard
            month={events.month}
            monthLabel={events.monthLabel}
            days={events.days}
            eventsByDay={events.eventsByDay}
            loading={events.loading}
            onPreviousMonth={events.goToPreviousMonth}
            onNextMonth={events.goToNextMonth}
            onSelectDay={openDay}
            onSelectEvent={selectCalendarEvent}
          />

          <div className="space-y-4">
            <RosterWeeklyPlannerCard onOpenPlanner={openWeeklyPlanner} />
            <RosterShiftTemplatesCard shifts={shifts} />
            <RosterToolsCard
              onAddOffDay={() => setAddOffDayOpen(true)}
              onQuickEntry={() => setManualEntryOpen(true)}
              onOpenAttendance={openAttendance}
            />
          </div>
        </div>
      </PageContainer>

      <AddOffDayDialog
        open={addOffDayOpen}
        guards={guards}
        onClose={() => setAddOffDayOpen(false)}
        onSaved={() => {
          setAddOffDayOpen(false);
          events.reload();
        }}
      />

      <EditOffDayDialog
        open={editOffDayOpen}
        event={selectedEvent}
        guards={guards}
        onClose={closeOffDayEditor}
        onSaved={() => {
          closeOffDayEditor();
          events.reload();
        }}
      />

      <DayEventsDialog
        open={dayEventsOpen}
        date={selectedDay}
        events={selectedDay ? rosterEventsForDay([...events.eventsByDay.values()].flat(), selectedDay) : []}
        onClose={closeDay}
        onSelectEvent={selectCalendarEvent}
      />

      <QuickEntryDialog
        open={manualEntryOpen}
        guards={guards}
        sites={sites}
        onClose={() => setManualEntryOpen(false)}
        onSaved={() => {
          setManualEntryOpen(false);
          events.reload();
        }}
      />
    </AuthenticatedLayout>
  );
}
