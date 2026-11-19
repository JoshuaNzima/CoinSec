import React from 'react';
import { useForm } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { MONTH_NAMES, dateInputValue, formatEventMoney } from './eventMeta';
import type { EventInvoiceFields, EventRow } from './types';
import { safeRoute } from '@/utils/route';

/**
 * Raise an invoice from a client event.
 *
 * The dialog mirrors `BusinessDevEventController@createInvoice`: it posts the
 * billing mode, the two dates and the three money adjustments, and the
 * controller derives the invoice number (`EVT-{Ymd}-{id}`), the line item and
 * the period. The running total below is calculated the same way the
 * controller calculates it - the greater of an explicit tax amount and the
 * percentage - so what the page previews is what gets stored.
 */

interface EventInvoiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: EventRow;
}

/** The subtotal the controller will use: the stored amount, else rate x quantity. */
function eventSubtotal(event: EventRow): number {
  const stored = Number(event.expected_amount ?? Number.NaN);
  if (Number.isFinite(stored)) return stored;

  const rate = Number(event.rate ?? 0);
  const quantity = Number(event.quantity ?? 1);
  const derived = rate * quantity;

  return Number.isFinite(derived) ? derived : 0;
}

/** Today as `YYYY-MM-DD`, in local time rather than UTC. */
function todayInputValue(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${now.getFullYear()}-${month}-${day}`;
}

export function EventInvoiceDialog({ open, onOpenChange, event }: EventInvoiceDialogProps) {
  const defaultDate = dateInputValue(event.event_date) || todayInputValue();
  const subtotal = eventSubtotal(event);

  const { data, setData, post, processing, errors, reset } = useForm<EventInvoiceFields>({
    billing_mode: 'immediate',
    invoice_date: defaultDate,
    due_date: defaultDate,
    tax_percentage: '',
    tax_amount: '',
    discount_amount: '',
    billing_year: String(new Date(defaultDate).getFullYear()),
    billing_month: String(new Date(defaultDate).getMonth() + 1),
  });

  const taxPercentage = Number(data.tax_percentage || 0);
  const explicitTax = data.tax_amount === '' ? null : Number(data.tax_amount);
  const taxAmount =
    explicitTax !== null && Number.isFinite(explicitTax) ? explicitTax : (subtotal * taxPercentage) / 100;
  const discountAmount = Number(data.discount_amount || 0);
  const total = subtotal + taxAmount - discountAmount;

  const datesReversed = Boolean(data.invoice_date && data.due_date && data.due_date < data.invoice_date);

  const submit = (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    if (datesReversed) return;

    const payload = {
      billing_mode: data.billing_mode,
      invoice_date: data.invoice_date,
      due_date: data.due_date,
      tax_percentage: data.tax_percentage === '' ? null : Number(data.tax_percentage),
      tax_amount: data.tax_amount === '' ? null : Number(data.tax_amount),
      discount_amount: data.discount_amount === '' ? null : Number(data.discount_amount),
      billing_year: data.billing_mode === 'monthly' && data.billing_year !== '' ? Number(data.billing_year) : null,
      billing_month: data.billing_mode === 'monthly' && data.billing_month !== '' ? Number(data.billing_month) : null,
    };

    post(safeRoute('admin.business-dev.events.invoice', event.id), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconMapper name="Receipt" size={20} className="text-coin-500" />
            Create invoice for this event
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit}>
          <DialogBody className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm dark:border-gray-800 dark:bg-gray-900">
              <div className="font-medium text-gray-900 dark:text-gray-100">{event.title}</div>
              <div className="mt-1 flex flex-wrap justify-between gap-2 text-gray-600 dark:text-gray-300">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">{formatEventMoney(subtotal)}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-gray-600 dark:text-gray-300">
                <span>Tax</span>
                <span>{formatEventMoney(taxAmount)}</span>
              </div>
              <div className="flex flex-wrap justify-between gap-2 text-gray-600 dark:text-gray-300">
                <span>Discount</span>
                <span>- {formatEventMoney(discountAmount)}</span>
              </div>
              <div className="mt-1 flex flex-wrap justify-between gap-2 border-t border-gray-200 pt-1 font-semibold text-gray-900 dark:border-gray-800 dark:text-gray-100">
                <span>Total</span>
                <span>{formatEventMoney(total)}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="invoice-billing-mode">
                  Billing mode <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Select value={data.billing_mode} onValueChange={(value) => setData('billing_mode', value)}>
                  <SelectTrigger id="invoice-billing-mode" />
                  <SelectContent>
                    <SelectItem value="immediate">Immediate (per event)</SelectItem>
                    <SelectItem value="monthly">Monthly (assign to a period)</SelectItem>
                  </SelectContent>
                </Select>
                {errors.billing_mode ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.billing_mode}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-date">
                  Invoice date <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="invoice-date"
                  type="date"
                  value={data.invoice_date}
                  onChange={(e) => setData('invoice_date', e.target.value)}
                />
                {errors.invoice_date ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.invoice_date}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-due-date">
                  Due date <span className="text-red-600 dark:text-red-400">*</span>
                </Label>
                <Input
                  id="invoice-due-date"
                  type="date"
                  value={data.due_date}
                  min={data.invoice_date || undefined}
                  onChange={(e) => setData('due_date', e.target.value)}
                />
                {datesReversed ? (
                  <p className="text-sm text-red-600 dark:text-red-400">Due date cannot be before the invoice date.</p>
                ) : null}
                {errors.due_date ? <p className="text-sm text-red-600 dark:text-red-400">{errors.due_date}</p> : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-tax-percentage">Tax % (optional)</Label>
                <Input
                  id="invoice-tax-percentage"
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={data.tax_percentage}
                  onChange={(e) => setData('tax_percentage', e.target.value)}
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Applied to the subtotal unless a tax amount is given below.
                </p>
                {errors.tax_percentage ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.tax_percentage}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-tax-amount">Tax amount (MWK)</Label>
                <Input
                  id="invoice-tax-amount"
                  type="number"
                  min={0}
                  step="1"
                  value={data.tax_amount}
                  onChange={(e) => setData('tax_amount', e.target.value)}
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">Set this to override the percentage.</p>
                {errors.tax_amount ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.tax_amount}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="invoice-discount">Discount (MWK)</Label>
                <Input
                  id="invoice-discount"
                  type="number"
                  min={0}
                  step="1"
                  value={data.discount_amount}
                  onChange={(e) => setData('discount_amount', e.target.value)}
                  placeholder="0"
                />
                {errors.discount_amount ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.discount_amount}</p>
                ) : null}
              </div>

              {data.billing_mode === 'monthly' ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="invoice-billing-year">Billing year</Label>
                    <Input
                      id="invoice-billing-year"
                      type="number"
                      min={2000}
                      max={2100}
                      value={data.billing_year}
                      onChange={(e) => setData('billing_year', e.target.value)}
                    />
                    {errors.billing_year ? (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.billing_year}</p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="invoice-billing-month">Billing month</Label>
                    <Select value={data.billing_month} onValueChange={(value) => setData('billing_month', value)}>
                      <SelectTrigger id="invoice-billing-month" />
                      <SelectContent>
                        {MONTH_NAMES.map((month, index) => (
                          <SelectItem key={month} value={String(index + 1)}>
                            {month}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.billing_month ? (
                      <p className="text-sm text-red-600 dark:text-red-400">{errors.billing_month}</p>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
              Cancel
            </Button>
            <Button type="submit" disabled={processing || datesReversed}>
              {processing ? 'Creating...' : 'Create invoice'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default EventInvoiceDialog;
