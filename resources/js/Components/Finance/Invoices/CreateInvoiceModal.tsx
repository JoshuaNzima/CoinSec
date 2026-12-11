import React, { useEffect, useState } from 'react';
import { safeRoute } from '@/utils/route';
import { useForm } from '@inertiajs/react';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { formatCurrencyMWK } from '@/Components/format';
import type { ClientOption, ClientServicesItem, CreateInvoiceFormData, InvoiceLineItemInput } from './types';
import { MONTH_NAMES } from './types';
import { computeInvoiceTotals } from './invoiceTotals';
import LineItemsEditor from './LineItemsEditor';

interface Props {
  open: boolean;
  onClose: () => void;
  clients: ClientOption[];
  defaultBilling?: { year: number; month: number };
  invoiceDefaults?: { default_tax_percentage: number; payment_terms_days: number };
}

const inputClass =
  'mt-2 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-coin-500 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300';

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function isoDaysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export default function CreateInvoiceModal({ open, onClose, clients, defaultBilling, invoiceDefaults }: Props) {
  const paymentTermsDays = invoiceDefaults?.payment_terms_days ?? 30;
  const standardVatRate = invoiceDefaults?.default_tax_percentage ?? 17.5;
  const { data, setData, post, processing, errors, reset } = useForm<CreateInvoiceFormData>({
    invoice_number: '',
    client_id: '',
    client_name: '',
    client_email: '',
    billing_year: defaultBilling?.year ?? new Date().getFullYear(),
    billing_month: defaultBilling?.month ?? new Date().getMonth() + 1,
    subtotal: 0,
    tax_percentage: standardVatRate,
    tax_amount: 0,
    discount_amount: 0,
    total_amount: 0,
    invoice_date: todayISO(),
    due_date: isoDaysFromNow(paymentTermsDays),
    description: '',
    notes: '',
    line_items: [{ description: '', quantity: 1, unit_price: 0, tax_category: 'standard', price_includes_vat: false }],
  });

  const [servicesLoading, setServicesLoading] = useState(false);

  const applyItems = (items: InvoiceLineItemInput[]) => {
    const classifiedItems = items.map((item) => ({
      ...item,
      tax_category: item.tax_category ?? 'standard',
    }));
    const totals = computeInvoiceTotals(classifiedItems, standardVatRate, data.discount_amount);
    setData((current) => ({
      ...current,
      line_items: classifiedItems,
      subtotal: totals.subtotal,
      tax_amount: totals.tax_amount,
      total_amount: totals.total_amount,
    }));
  };

  const fetchNextNumber = async () => {
    try {
      const response = await fetch(safeRoute('finance.invoices.next-number'));
      const json = (await response.json()) as { invoice_number?: string };
      if (json?.invoice_number) setData('invoice_number', json.invoice_number);
    } catch {
      // Non-fatal: the user can type the number manually.
    }
  };

  useEffect(() => {
    if (!open || data.invoice_number) return;
    fetchNextNumber();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const loadClientServices = async () => {
    const clientId = Number(data.client_id);
    if (!clientId) return;
    try {
      setServicesLoading(true);
      const url = `${safeRoute('finance.invoices.service-line-items')}?client_id=${encodeURIComponent(String(clientId))}`;
      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const json = (await response.json()) as { items?: ClientServicesItem[] };
      applyItems(Array.isArray(json.items) ? json.items : []);
    } finally {
      setServicesLoading(false);
    }
  };

  const handleClientSelect = (value: string) => {
    const id = value ? Number(value) : '';
    const client = id ? clients.find((c) => Number(c.id) === id) : undefined;
    setData((current) => ({
      ...current,
      client_id: id,
      client_name: client?.name ?? '',
      client_email: client?.email ?? '',
    }));
  };

  const handleDiscountChange = (value: string) => {
    const discount = Number(value) || 0;
    const totals = computeInvoiceTotals(data.line_items, standardVatRate, discount);
    setData((current) => ({
      ...current,
      discount_amount: discount,
      total_amount: totals.total_amount,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('finance.invoices.store'), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !processing) onClose();
      }}
    >
      <DialogContent size="7xl">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <DialogHeader>
            <div className="flex items-start justify-between gap-6">
              <div>
                <DialogTitle>New invoice</DialogTitle>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Add the client, billing dates, and items to prepare this invoice.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={processing}
                aria-label="Close invoice form"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
              >
                ✕
              </button>
            </div>
          </DialogHeader>

          <DialogBody className="max-h-[calc(85vh-10rem)] overflow-y-auto">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
              <div className="min-w-0 space-y-6">
                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                  <div className="mb-5">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Invoice details</h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Choose a client and set the invoice and billing period.
                    </p>
                  </div>
                  <div className="grid gap-x-5 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
                    <div className="xl:col-span-2">
                      <label className={labelClass} htmlFor="invoice-number">
                        Invoice number
                      </label>
                      <div className="mt-2 flex gap-2">
                        <input
                          id="invoice-number"
                          value={data.invoice_number}
                          onChange={(e) => setData('invoice_number', e.target.value)}
                          className={`${inputClass} mt-0 min-w-0 flex-1`}
                        />
                        <button
                          type="button"
                          onClick={fetchNextNumber}
                          className="min-h-11 shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
                          title="Auto-generate invoice number"
                        >
                          Auto-generate
                        </button>
                      </div>
                      {errors.invoice_number && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.invoice_number}</p>
                      )}
                    </div>
                    <div className="xl:col-span-2">
                      <label className={labelClass} htmlFor="invoice-client">
                        Client
                      </label>
                      <select
                        id="invoice-client"
                        value={String(data.client_id || '')}
                        onChange={(e) => handleClientSelect(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Select client</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name}
                          </option>
                        ))}
                      </select>
                      {errors.client_id && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.client_id}</p>
                      )}
                    </div>
                    <div className="xl:col-span-2">
                      <label className={labelClass} htmlFor="invoice-client-name">
                        Client name *
                      </label>
                      <input
                        id="invoice-client-name"
                        required
                        value={data.client_name}
                        onChange={(e) => setData('client_name', e.target.value)}
                        className={inputClass}
                      />
                      {errors.client_name && (
                        <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.client_name}</p>
                      )}
                    </div>
                    <div className="xl:col-span-2">
                      <label className={labelClass} htmlFor="invoice-client-email">
                        Client email
                      </label>
                      <input
                        id="invoice-client-email"
                        type="email"
                        value={data.client_email}
                        onChange={(e) => setData('client_email', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="invoice-date">
                        Invoice date *
                      </label>
                      <input
                        id="invoice-date"
                        type="date"
                        required
                        value={data.invoice_date}
                        onChange={(e) => setData('invoice_date', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="invoice-due-date">
                        Due date *
                      </label>
                      <input
                        id="invoice-due-date"
                        type="date"
                        required
                        value={data.due_date}
                        onChange={(e) => setData('due_date', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="invoice-billing-year">
                        Billing year
                      </label>
                      <input
                        id="invoice-billing-year"
                        type="number"
                        min={2000}
                        max={2100}
                        value={data.billing_year}
                        onChange={(e) => setData('billing_year', Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="invoice-billing-month">
                        Billing month
                      </label>
                      <select
                        id="invoice-billing-month"
                        value={data.billing_month}
                        onChange={(e) => setData('billing_month', Number(e.target.value))}
                        className={inputClass}
                      >
                        {MONTH_NAMES.map((month, index) => (
                          <option key={month} value={index + 1}>
                            {month}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                <LineItemsEditor
                  items={data.line_items}
                  onChange={applyItems}
                  onLoadClientServices={loadClientServices}
                  canLoadClientServices={Boolean(data.client_id)}
                  loadingServices={servicesLoading}
                />
              </div>

              <aside className="space-y-5 lg:sticky lg:top-0 lg:self-start">
                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Invoice summary</h3>
                  <div className="mt-5 space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300">Subtotal</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(data.subtotal)}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-300">
                        <span>VAT ({standardVatRate}% on standard-rated items)</span>
                      </div>
                      <p className="mt-1 text-right text-sm font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(data.tax_amount)}
                      </p>
                      <p className="mt-1 text-right text-xs text-gray-500 dark:text-gray-400">
                        Zero-rated and exempt items are excluded.
                      </p>
                    </div>
                    <div>
                      <label
                        className="flex items-center justify-between gap-3 text-sm text-gray-600 dark:text-gray-300"
                        htmlFor="invoice-discount"
                      >
                        <span>Discount</span>
                        <input
                          id="invoice-discount"
                          type="number"
                          min={0}
                          step={0.01}
                          value={data.discount_amount}
                          onChange={(e) => handleDiscountChange(e.target.value)}
                          className="min-h-10 w-32 rounded-lg border border-gray-300 bg-white px-3 text-right text-gray-900 focus:border-coin-500 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                        />
                      </label>
                    </div>
                    <div className="border-t border-gray-200 pt-4 dark:border-gray-700">
                      <div className="text-sm text-gray-600 dark:text-gray-300">Total due</div>
                      <div className="mt-1 text-2xl font-bold text-coin-700 dark:text-coin-200">
                        {formatCurrencyMWK(data.total_amount)}
                      </div>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                  <label className={labelClass} htmlFor="invoice-notes">
                    Notes and payment terms
                  </label>
                  <textarea
                    id="invoice-notes"
                    rows={5}
                    value={data.notes}
                    onChange={(e) => setData('notes', e.target.value)}
                    className={`${inputClass} resize-y`}
                    placeholder="Add payment terms or notes for the client"
                  />
                </section>
              </aside>
            </div>
          </DialogBody>

          <DialogFooter>
            <button
              type="button"
              onClick={onClose}
              disabled={processing}
              className="min-h-11 rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="min-h-11 rounded-lg bg-coin-700 px-5 py-2 text-sm font-semibold text-white hover:bg-coin-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {processing ? 'Saving invoice…' : 'Save invoice'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
