import React from 'react';
import { Link } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import {
  billingTypeLabel,
  eventCategoryLabel,
  eventStatusMeta,
  formatEventDate,
  formatEventMoney,
  formatEventTimeRange,
} from './eventMeta';
import type { EventRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Read-only detail view for a client event.
 *
 * The dashboard already holds the whole row - the list query selects every
 * column and eager-loads the client - so this dialog renders from the prop and
 * does not fetch. The previous version issued a JSON request on open and had a
 * loader and a failure path for data it already had.
 */

interface EventDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: EventRow;
  clients: Array<{ id: number; name: string }>;
  onEdit: (event: EventRow) => void;
  onInvoice: (event: EventRow) => void;
}

/** One labelled row of the detail grid. */
function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-gray-700 dark:text-gray-300">{label}</dt>
      <dd className="text-gray-900 dark:text-gray-100">{children}</dd>
    </div>
  );
}

export function EventDetailsDialog({ open, onOpenChange, event, clients, onEdit, onInvoice }: EventDetailsDialogProps) {
  const statusMeta = eventStatusMeta(event.status);
  const clientName =
    event.client?.name ?? clients.find((client) => client.id === event.client_id)?.name ?? 'Unassigned';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="CalendarDays" size={20} className="text-coin-500" />
            {event.title}
          </DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4 text-sm">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Detail label="Client">{clientName}</Detail>
            <Detail label="Date">{formatEventDate(event.event_date)}</Detail>
            <Detail label="Time">{formatEventTimeRange(event.start_time, event.end_time)}</Detail>
            <Detail label="Status">
              <Badge variant={statusMeta.badge} className="mt-0.5">
                {statusMeta.label}
              </Badge>
            </Detail>
            <Detail label="Category">{eventCategoryLabel(event.category)}</Detail>
            <Detail label="Billing">
              {billingTypeLabel(event.billing_type)} at {formatEventMoney(event.rate)} x {event.quantity}
            </Detail>
            <Detail label="Expected amount">
              <span className="font-semibold">{formatEventMoney(event.expected_amount)}</span>
            </Detail>
            <Detail label="K9 units">{event.k9_units ?? 0}</Detail>
          </dl>

          {event.location ? (
            <div>
              <div className="font-medium text-gray-700 dark:text-gray-300">Location</div>
              <div className="mt-1 whitespace-pre-wrap rounded-md bg-gray-50 px-3 py-2 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
                {event.location}
              </div>
            </div>
          ) : null}

          {event.notes ? (
            <div>
              <div className="font-medium text-gray-700 dark:text-gray-300">Notes</div>
              <div className="mt-1 whitespace-pre-wrap rounded-md bg-gray-50 px-3 py-2 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
                {event.notes}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 border-t border-gray-200 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link href={safeRoute('admin.business-dev.contracts.index')}>
                <IconMapper name="FileText" size={16} className="mr-2" />
                Contracts
              </Link>
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                onOpenChange(false);
                onInvoice(event);
              }}
            >
              <IconMapper name="Receipt" size={16} className="mr-2" />
              Create invoice
            </Button>
            <Button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onEdit(event);
              }}
            >
              <IconMapper name="Pencil" size={16} className="mr-2" />
              Edit event
            </Button>
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export default EventDetailsDialog;
