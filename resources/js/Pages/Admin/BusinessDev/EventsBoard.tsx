import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import {
  eventCategoryLabel,
  eventStatusMeta,
  formatEventDate,
  formatEventMoney,
  formatEventTimeRange,
} from './eventMeta';
import type { ClientOption, EventRow, Paginated } from './types';
import { safeRoute } from '@/utils/route';

/**
 * The dashboard's events list.
 *
 * The paginator is the shared `Pagination` primitive, driven by the flat
 * fields of the Laravel payload. The previous version guarded its hand-rolled
 * links with `events.meta.last_page` - a key a Laravel paginator never sends -
 * so on a list longer than one page the guard read `undefined` and the controls
 * silently never rendered. `Pagination` reads `current_page` / `last_page`
 * directly and returns `null` when there is only one page.
 *
 * The row actions are declared once and rendered on both surfaces, so a control
 * cannot exist on the table and be missing from the phone list.
 */

interface EventsBoardProps {
  events: Paginated<EventRow>;
  clients: ClientOption[];
  onCreate: () => void;
  onView: (event: EventRow) => void;
  onEdit: (event: EventRow) => void;
  onInvoice: (event: EventRow) => void;
  onDelete: (event: EventRow) => void;
}

/** The client name for a row, from the eager-loaded relation or the option list. */
function clientNameFor(event: EventRow, clients: ClientOption[]): string {
  return event.client?.name ?? clients.find((client) => client.id === event.client_id)?.name ?? 'Unassigned';
}

/** The K9 line under an event title. */
function k9Label(units: number | null): string {
  if (!units) return 'No K9 units';

  return `${units} K9 unit${units === 1 ? '' : 's'}`;
}

/** The four row controls, shared by the phone list and the desktop table. */
function EventRowActions({
  event,
  onView,
  onEdit,
  onInvoice,
  onDelete,
}: {
  event: EventRow;
  onView: (event: EventRow) => void;
  onEdit: (event: EventRow) => void;
  onInvoice: (event: EventRow) => void;
  onDelete: (event: EventRow) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <button
        type="button"
        onClick={() => onView(event)}
        className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
      >
        View
      </button>
      <button
        type="button"
        onClick={() => onEdit(event)}
        className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onInvoice(event)}
        className="font-medium text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-200"
      >
        Invoice
      </button>
      <button
        type="button"
        onClick={() => onDelete(event)}
        className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
      >
        Delete
      </button>
    </div>
  );
}

export function EventsBoard({ events, clients, onCreate, onView, onEdit, onInvoice, onDelete }: EventsBoardProps) {
  const hasRows = events.data.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="CalendarDays" size={20} className="text-coin-500" />
          Upcoming & recent events
        </CardTitle>
      </CardHeader>

      <CardContent className={hasRows ? 'p-0' : 'pt-0'}>
        {hasRows ? (
          <>
            {/* Narrow viewports get one card per event: a seven column table
                does not survive a phone width. */}
            <ul className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
              {events.data.map((event) => {
                const statusMeta = eventStatusMeta(event.status);
                const clientName = clientNameFor(event, clients);

                return (
                  <li key={event.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-gray-100">{event.title}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                          {formatEventDate(event.event_date)} - {formatEventTimeRange(event.start_time, event.end_time)}
                        </p>
                      </div>
                      <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                    </div>

                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div className="col-span-2">
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Client</dt>
                        <dd className="text-gray-900 dark:text-gray-100">{clientName}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Category</dt>
                        <dd className="text-gray-900 dark:text-gray-100">{eventCategoryLabel(event.category)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-gray-500 dark:text-gray-400">Expected</dt>
                        <dd className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatEventMoney(event.expected_amount)}
                        </dd>
                      </div>
                    </dl>

                    <EventRowActions
                      event={event}
                      onView={onView}
                      onEdit={onEdit}
                      onInvoice={onInvoice}
                      onDelete={onDelete}
                    />
                  </li>
                );
              })}
            </ul>

            <div className="hidden lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Expected</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {events.data.map((event) => {
                    const statusMeta = eventStatusMeta(event.status);
                    const clientName = clientNameFor(event, clients);

                    return (
                      <TableRow key={event.id}>
                        <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                          <span className="block">{formatEventDate(event.event_date)}</span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {formatEventTimeRange(event.start_time, event.end_time)}
                          </span>
                        </TableCell>
                        <TableCell className="text-gray-700 dark:text-gray-200">
                          <span className="block max-w-[180px] truncate" title={clientName}>
                            {clientName}
                          </span>
                        </TableCell>
                        <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                          <span className="block max-w-xs truncate" title={event.title}>
                            {event.title}
                          </span>
                          <span className="block max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">
                            {k9Label(event.k9_units)}
                          </span>
                        </TableCell>
                        <TableCell className="text-gray-700 dark:text-gray-200">
                          {eventCategoryLabel(event.category)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-gray-700 dark:text-gray-200">
                          {formatEventMoney(event.expected_amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end">
                            <EventRowActions
                              event={event}
                              onView={onView}
                              onEdit={onEdit}
                              onInvoice={onInvoice}
                              onDelete={onDelete}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <Pagination
              currentPage={events.current_page}
              lastPage={events.last_page}
              total={events.total}
              perPage={events.per_page}
              from={events.from ?? 0}
              to={events.to ?? 0}
              baseUrl={safeRoute('admin.business-dev')}
            />
          </>
        ) : (
          <EmptyState
            title="No client events yet"
            description="An event records what a client has booked, when it runs and what it is expected to earn."
            icon={<IconMapper name="CalendarDays" size={28} />}
            action={
              <Button type="button" onClick={onCreate}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New event
              </Button>
            }
          />
        )}
      </CardContent>
    </Card>
  );
}

export default EventsBoard;
