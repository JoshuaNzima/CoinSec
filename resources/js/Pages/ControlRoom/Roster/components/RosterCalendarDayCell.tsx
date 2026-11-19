import React from 'react';
import { ROSTER_DAY_EVENT_PREVIEW_COUNT } from '../useRosterEvents';
import { rosterEventPillClass } from '../rosterDisplay';
import type { RosterEvent } from '../rosterTypes';

// ===================================================================
// One month-grid cell (master Wave 3.1, Control Room cluster)
// ===================================================================
// The old cell was a `<button>` with a clickable `<span>` inside it for each
// event pill. A control nested inside a control is invalid, and it behaved the
// way invalid markup usually does: the inner `stopPropagation` was the only
// thing keeping the day dialog from opening every time an operator tried to
// edit an off-day, and a keyboard user could not reach the pills at all.
//
// The layout here is the standard fix - one full-cell overlay button that opens
// the day, and real sibling buttons for the pills sitting above it. Nothing is
// nested, both actions are reachable by keyboard, and the pills keep the taller
// hit area a phone needs.
// ===================================================================

export interface RosterCalendarDayCellProps {
  day: Date;
  /** False for the leading/trailing cells the grid borrows from its neighbours. */
  isCurrentMonth: boolean;
  isToday: boolean;
  events: RosterEvent[];
  onSelectDay: (day: Date) => void;
  onSelectEvent: (event: RosterEvent) => void;
}

export default function RosterCalendarDayCell({
  day,
  isCurrentMonth,
  isToday,
  events,
  onSelectDay,
  onSelectEvent,
}: RosterCalendarDayCellProps) {
  const isWeekend = day.getDay() === 0 || day.getDay() === 6;
  const visibleEvents = events.slice(0, ROSTER_DAY_EVENT_PREVIEW_COUNT);
  const hiddenCount = events.length - visibleEvents.length;

  const surfaceClass = isCurrentMonth
    ? isWeekend
      ? 'bg-coin-50/50 hover:bg-coin-50 dark:bg-coin-950/10 dark:hover:bg-coin-950/20'
      : 'bg-white hover:bg-gray-50 dark:bg-gray-900 dark:hover:bg-gray-800/60'
    : 'bg-gray-50 text-gray-400 hover:bg-gray-100 dark:bg-gray-950 dark:text-gray-700 dark:hover:bg-gray-900';

  const dayLabel = day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div
      className={`relative min-h-24 border-b border-r border-gray-200 p-2 text-left transition-colors dark:border-gray-800 ${surfaceClass} ${
        isToday ? 'ring-2 ring-inset ring-coin-600' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onSelectDay(day)}
        aria-label={`Review roster events for ${dayLabel}`}
        className="absolute inset-0 h-full w-full rounded-none focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coin-600"
      />

      <div className="pointer-events-none relative">
        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
          <span>{day.getDate()}</span>
          {isToday && (
            <span className="rounded-full bg-coin-700 px-1.5 py-0.5 text-[10px] text-white">Today</span>
          )}
        </div>

        <div className="space-y-1">
          {visibleEvents.map((event) => (
            <button
              key={`${event.entity}-${event.entity_id}-${event.date}`}
              type="button"
              onClick={() => onSelectEvent(event)}
              title={event.title}
              className={`pointer-events-auto block w-full truncate rounded px-2 py-1 text-left text-[11px] text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 dark:focus-visible:ring-white ${rosterEventPillClass(event.color)}`}
            >
              {event.title}
            </button>
          ))}
          {hiddenCount > 0 && (
            <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">+{hiddenCount} more</div>
          )}
        </div>
      </div>
    </div>
  );
}
