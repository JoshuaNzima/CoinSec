import React from 'react';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import RosterCalendarDayCell from './RosterCalendarDayCell';
import {
  ROSTER_EVENT_KIND_LABEL,
  ROSTER_EVENT_SWATCH_CLASS,
  ROSTER_WEEKDAY_LABELS,
  rosterYmd,
} from '../rosterDisplay';
import type { RosterEvent, RosterEventKind } from '../rosterTypes';

// ===================================================================
// Monthly roster calendar (master Wave 3.1, Control Room cluster)
// ===================================================================
// The board the page is built around: a month header with its step controls, a
// legend, the weekday strip and the 42-cell grid. It was ~120 lines of the old
// page body interleaved with the state that fed it; it now takes that state as
// props and renders nothing else.
//
// The empty state is deliberate. The old grid rendered an empty 42-cell board
// while its first feed was still in flight and gave no hint that anything was
// loading beyond a small spinner in the legend row - on a slow connection that
// reads as "no holidays and no off-days this month", which is the one thing a
// roster must not get wrong. The overlay below says what is actually happening.
// ===================================================================

/** One legend entry. */
function LegendPill({ kind }: { kind: RosterEventKind }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-2.5 py-1 dark:border-gray-700 dark:bg-gray-950">
      <span className={`h-2.5 w-2.5 rounded-sm ${ROSTER_EVENT_SWATCH_CLASS[kind]}`} />
      {ROSTER_EVENT_KIND_LABEL[kind]}
    </span>
  );
}

export interface RosterCalendarCardProps {
  /** The month the grid is centred on, for the leading/trailing cell shading. */
  month: Date;
  monthLabel: string;
  days: Date[];
  eventsByDay: Map<string, RosterEvent[]>;
  loading: boolean;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  onSelectDay: (day: Date) => void;
  onSelectEvent: (event: RosterEvent) => void;
}

export default function RosterCalendarCard({
  month,
  monthLabel,
  days,
  eventsByDay,
  loading,
  onPreviousMonth,
  onNextMonth,
  onSelectDay,
  onSelectEvent,
}: RosterCalendarCardProps) {
  const today = rosterYmd(new Date());

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-gray-200 px-4 py-4 dark:border-gray-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-950 dark:text-white">Monthly roster calendar</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Select a day to review its off-days and holidays.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onPreviousMonth} aria-label="Previous month">
              <IconMapper name="ChevronLeft" size={16} />
            </Button>
            <div
              className="min-w-40 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2 text-center text-sm font-semibold text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
              aria-live="polite"
            >
              {monthLabel}
            </div>
            <Button type="button" variant="outline" onClick={onNextMonth} aria-label="Next month">
              <IconMapper name="ChevronRight" size={16} />
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
          <LegendPill kind="holiday" />
          <LegendPill kind="off_day" />
          {loading && (
            <span className="inline-flex items-center gap-2" role="status">
              <IconMapper name="Loader2" size={14} className="animate-spin" />
              Loading calendar
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:bg-gray-950/40 dark:text-gray-400">
        {ROSTER_WEEKDAY_LABELS.map((day) => (
          <div key={day} className="px-1 py-3">
            {day}
          </div>
        ))}
      </div>

      <div className="relative grid grid-cols-7">
        {days.map((day) => {
          const key = rosterYmd(day);
          return (
            <RosterCalendarDayCell
              key={key}
              day={day}
              isCurrentMonth={day.getMonth() === month.getMonth()}
              isToday={key === today}
              events={eventsByDay.get(key) ?? []}
              onSelectDay={onSelectDay}
              onSelectEvent={onSelectEvent}
            />
          );
        })}

        {loading && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-gray-950/60">
            <span className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
              Loading events
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
