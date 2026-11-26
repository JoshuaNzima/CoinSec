import React from 'react';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { ROSTER_EVENT_KIND_LABEL, rosterEventPillClass } from '../rosterDisplay';
import type { RosterEvent } from '../rosterTypes';

// ===================================================================
// Day events dialog (master Wave 3.1, Control Room cluster)
// ===================================================================
// What the calendar draws on one day, and the way into the editor for any
// off-day it finds. The old body built this on the legacy `@/Components/Modal`
// shell (design contract 7.2.1, banned 8.14) and made every row a button that
// called the same `onEdit` handler - including holidays, which the edit form
// could not do anything with. Clicking a holiday opened an edit dialog on which
// every control was inert.
//
// Holidays are read-only here and say so. They are recorded in the HR module, and
// the roster only draws them; the old page's own copy said the same thing in its
// subtitle ("holidays visible via events"), so the UI now matches it.
// ===================================================================

export interface DayEventsDialogProps {
  open: boolean;
  /** The day being reviewed, or null when the dialog is idle. */
  date: Date | null;
  events: RosterEvent[];
  onClose: () => void;
  /** Open the editor for one off-day. */
  onSelectEvent: (event: RosterEvent) => void;
}

export default function DayEventsDialog({ open, date, events, onClose, onSelectEvent }: DayEventsDialogProps) {
  if (!date) return null;

  const heading = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
        </DialogHeader>

        <DialogBody className="max-h-[60vh] overflow-y-auto">
          {events.length === 0 ? (
            <EmptyState
              title="No roster events"
              description="This date has no scheduled shifts, holidays, or off-day records."
              size="sm"
              contentClassName="py-6"
            />
          ) : (
            <div className="space-y-2">
              {events.map((event) => {
                const key = `${event.entity}-${event.entity_id}-${event.date}`;
                const label = ROSTER_EVENT_KIND_LABEL[event.type];
                const fill = rosterEventPillClass(event.color);

                if (event.type === 'holiday' || event.type === 'shift' || event.type === 'scheduled_off_day') {
                  const isShift = event.type === 'shift';
                  const offDayReason =
                    event.meta?.reason === 'default_off_day'
                      ? 'Recurring weekly off day'
                      : event.meta?.reason === 'template_off'
                        ? 'Rota-template off day'
                        : event.meta?.reason?.startsWith('intent:')
                          ? 'Dated off-day exception'
                          : 'Scheduled off day';
                  return (
                    <div key={key} className={`rounded-xl px-4 py-3 text-white ${fill}`}>
                      <div className="flex items-center gap-2 font-semibold">
                        <IconMapper name={isShift ? 'Clock' : 'CalendarDays'} size={16} />
                        {event.title}
                      </div>
                      <div className="mt-1 text-xs opacity-80">
                        {isShift
                          ? [event.meta?.start_time && event.meta?.end_time
                              ? `${event.meta.start_time}–${event.meta.end_time}`
                              : null,
                            event.meta?.shift_type,
                            event.meta?.status]
                              .filter(Boolean)
                              .join(' · ')
                          : event.type === 'scheduled_off_day'
                            ? offDayReason
                            : `${label} - recorded in the HR leave calendar`}
                      </div>
                    </div>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onSelectEvent(event)}
                    className={`block w-full rounded-xl px-4 py-3 text-left text-white transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 dark:focus-visible:ring-white ${fill}`}
                  >
                    <div className="font-semibold">{event.title}</div>
                    <div className="mt-1 text-xs opacity-80">{label} - select to amend or remove</div>
                  </button>
                );
              })}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
