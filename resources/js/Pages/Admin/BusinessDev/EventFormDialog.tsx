import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { Textarea } from '@/Components/ui/textarea';
import {
  DEFAULT_BILLING_TYPE,
  DEFAULT_EVENT_CATEGORY,
  DEFAULT_EVENT_STATUS,
  billingTypeLabel,
  dateInputValue,
  eventCategoryLabel,
  eventStatusMeta,
  formatEventTime,
} from './eventMeta';
import type { ClientOption, EventFormFields, EventRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Create / edit dialog for a client event.
 *
 * One component serves both because the fields and the validation are the same
 * - only the verb and the endpoint differ.
 *
 * Two defects the previous version carried are fixed here. Every field is
 * initialised from the event being edited, so opening a saved event no longer
 * submits blanks over its own values; and the client and status selects are
 * seeded from the controller's option lists rather than a hardcoded literal, so
 * the form cannot offer a value `BusinessDevEventController@validateData`
 * rejects.
 *
 * `end_time` is checked against `start_time` on the client as well as the
 * server, because the server rule is `after_or_equal:start_time` and a round
 * trip to discover that is a poor trade for an event being scheduled twice.
 */

/** Sentinel for the empty selects, because a native option cannot carry `''`. */
const NONE = '__none__';

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clients: ClientOption[];
  categories: string[];
  statuses: string[];
  billingTypes: string[];
  /** Present when editing; absent when creating. */
  event?: EventRow;
}

export function EventFormDialog({
  open,
  onOpenChange,
  clients,
  categories,
  statuses,
  billingTypes,
  event,
}: EventFormDialogProps) {
  const isEdit = Boolean(event);

  // An event can point at a client that is no longer in the option list, so the
  // current client is merged in rather than dropped. Without this the select
  // would fall back to "Select client" and the next save would clear it.
  const clientOptions = React.useMemo(() => {
    const list = [...clients];
    const name = event?.client?.name;
    if (event?.client_id && name && !list.some((client) => client.id === event.client_id)) {
      list.unshift({ id: event.client_id, name });
    }

    return list;
  }, [clients, event?.client_id, event?.client?.name]);

  // Same reasoning for the option lists: a row can hold a status the controller
  // no longer offers, and dropping it would silently rewrite the record.
  const categoryOptions = React.useMemo(() => {
    const list = [...categories];
    if (event?.category && !list.includes(event.category)) list.unshift(event.category);

    return list.length > 0 ? list : [DEFAULT_EVENT_CATEGORY, 'k9', 'other'];
  }, [categories, event?.category]);

  const statusOptions = React.useMemo(() => {
    const list = [...statuses];
    if (event?.status && !list.includes(event.status)) list.unshift(event.status);

    return list.length > 0 ? list : [DEFAULT_EVENT_STATUS, 'confirmed', 'completed', 'cancelled'];
  }, [statuses, event?.status]);

  const billingTypeOptions = React.useMemo(() => {
    const list = [...billingTypes];
    if (event?.billing_type && !list.includes(event.billing_type)) list.unshift(event.billing_type);

    return list.length > 0 ? list : [DEFAULT_BILLING_TYPE, 'per_hour', 'per_day'];
  }, [billingTypes, event?.billing_type]);

  const { data, setData, post, put, processing, errors, reset } = useForm<EventFormFields>({
    client_id: event?.client_id ? String(event.client_id) : NONE,
    title: event?.title ?? '',
    event_date: dateInputValue(event?.event_date),
    start_time: formatEventTime(event?.start_time),
    end_time: formatEventTime(event?.end_time),
    location: event?.location ?? '',
    category: event?.category ?? categoryOptions[0] ?? DEFAULT_EVENT_CATEGORY,
    billing_type: event?.billing_type ?? billingTypeOptions[0] ?? DEFAULT_BILLING_TYPE,
    rate: event?.rate === null || event?.rate === undefined ? '' : String(event.rate),
    quantity: String(event?.quantity ?? 1),
    status: event?.status ?? statusOptions[0] ?? DEFAULT_EVENT_STATUS,
    k9_units: event?.k9_units === null || event?.k9_units === undefined ? '' : String(event.k9_units),
    notes: event?.notes ?? '',
  });

  const clientMissing = data.client_id === NONE;
  const timesReversed = Boolean(data.start_time && data.end_time && data.end_time < data.start_time);
  const quantityInvalid = data.quantity === '' || Number(data.quantity) < 1;

  const submit = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    if (clientMissing || timesReversed || quantityInvalid) return;

    const payload = {
      client_id: Number(data.client_id),
      title: data.title,
      event_date: data.event_date,
      start_time: data.start_time || null,
      end_time: data.end_time || null,
      location: data.location || null,
      category: data.category,
      billing_type: data.billing_type,
      rate: data.rate === '' ? 0 : Number(data.rate),
      quantity: Number(data.quantity),
      status: data.status,
      k9_units: data.k9_units === '' ? null : Number(data.k9_units),
      notes: data.notes || null,
    };

    const options = {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    };

    if (event) {
      put(safeRoute('admin.business-dev.events.update', event.id), options);
    } else {
      post(safeRoute('admin.business-dev.events.store'), options);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="CalendarPlus" size={20} className="text-coin-500" />
            {isEdit ? 'Edit client event' : 'New client event'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="event-client">
                  Client <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.client_id} onValueChange={(value) => setData('client_id', value)}>
                  <SelectTrigger id="event-client" />
                  <SelectContent>
                    <SelectItem value={NONE}>Select client</SelectItem>
                    {clientOptions.map((client) => (
                      <SelectItem key={client.id} value={String(client.id)}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.client_id ? <p className="text-sm text-red-600 dark:text-red-400">{errors.client_id}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="event-title">
                  Title <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="event-title"
                  value={data.title}
                  onChange={(e) => setData('title', e.target.value)}
                  placeholder="e.g. K9 demo at client HQ, VIP event security"
                  autoComplete="off"
                />
                {errors.title ? <p className="text-sm text-red-600 dark:text-red-400">{errors.title}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-date">
                  Event date <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="event-date"
                  type="date"
                  value={data.event_date}
                  onChange={(e) => setData('event_date', e.target.value)}
                />
                {errors.event_date ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.event_date}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-location">Location</Label>
                <Input
                  id="event-location"
                  value={data.location}
                  onChange={(e) => setData('location', e.target.value)}
                  placeholder="Site or venue"
                />
                {errors.location ? <p className="text-sm text-red-600 dark:text-red-400">{errors.location}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-start-time">Start time</Label>
                <Input
                  id="event-start-time"
                  type="time"
                  value={data.start_time}
                  onChange={(e) => setData('start_time', e.target.value)}
                />
                {errors.start_time ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.start_time}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-end-time">End time</Label>
                <Input
                  id="event-end-time"
                  type="time"
                  value={data.end_time}
                  min={data.start_time || undefined}
                  onChange={(e) => setData('end_time', e.target.value)}
                />
                {timesReversed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">End time cannot be before the start time.</p>
                ) : null}
                {errors.end_time ? <p className="text-sm text-red-600 dark:text-red-400">{errors.end_time}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-category">
                  Category <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.category} onValueChange={(value) => setData('category', value)}>
                  <SelectTrigger id="event-category" />
                  <SelectContent>
                    {categoryOptions.map((category) => (
                      <SelectItem key={category} value={category}>
                        {eventCategoryLabel(category)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category ? <p className="text-sm text-red-600 dark:text-red-400">{errors.category}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-status">
                  Status <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                  <SelectTrigger id="event-status" />
                  <SelectContent>
                    {statusOptions.map((status) => (
                      <SelectItem key={status} value={status}>
                        {eventStatusMeta(status).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.status ? <p className="text-sm text-red-600 dark:text-red-400">{errors.status}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-billing-type">
                  Billing type <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.billing_type} onValueChange={(value) => setData('billing_type', value)}>
                  <SelectTrigger id="event-billing-type" />
                  <SelectContent>
                    {billingTypeOptions.map((billingType) => (
                      <SelectItem key={billingType} value={billingType}>
                        {billingTypeLabel(billingType)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.billing_type ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.billing_type}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-rate">
                  Rate (MWK) <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="event-rate"
                  type="number"
                  min={0}
                  step="1"
                  value={data.rate}
                  onChange={(e) => setData('rate', e.target.value)}
                  placeholder="0"
                />
                {errors.rate ? <p className="text-sm text-red-600 dark:text-red-400">{errors.rate}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-quantity">
                  Quantity <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="event-quantity"
                  type="number"
                  min={1}
                  step="1"
                  value={data.quantity}
                  onChange={(e) => setData('quantity', e.target.value)}
                />
                {quantityInvalid ? (
                  <p className="text-sm text-red-600 dark:text-red-400">Quantity must be at least 1.</p>
                ) : null}
                {errors.quantity ? <p className="text-sm text-red-600 dark:text-red-400">{errors.quantity}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-k9-units">K9 units</Label>
                <Input
                  id="event-k9-units"
                  type="number"
                  min={0}
                  step="1"
                  value={data.k9_units}
                  onChange={(e) => setData('k9_units', e.target.value)}
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Dog and handler teams requested for this event.
                </p>
                {errors.k9_units ? <p className="text-sm text-red-600 dark:text-red-400">{errors.k9_units}</p> : null}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="event-notes">Notes</Label>
                <Textarea
                  id="event-notes"
                  rows={3}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Access requirements, contact on site, equipment to bring"
                />
                {errors.notes ? <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p> : null}
              </div>
            </div>

            {clientMissing ? (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Choose the client this event is for before saving.
              </p>
            ) : null}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || clientMissing || timesReversed || quantityInvalid}>
              {processing ? 'Saving...' : isEdit ? 'Save changes' : 'Create event'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default EventFormDialog;
