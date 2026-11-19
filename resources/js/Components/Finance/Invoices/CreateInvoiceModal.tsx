import React, { useEffect, useState } from 'react';
import { safeRoute } from '@/utils/route';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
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
  'mt-1 w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100';

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function isoDaysFromNow(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export default function CreateInvoiceModal({ open, onClose, clients, defaultBilling, invoiceDefaults }: Props) {
  const paymentTermsDays = invoiceDefaults?.payment_terms_days ?? 30;
  const { data, setData, post, processing, errors, reset } = useForm<CreateInvoiceFormData>({
    invoice_number: '',
    client_id: '',
    client_name: '',
    client_email: '',
    billing_year: defaultBilling?.year ?? new Date().getFullYear(),
    billing_month: defaultBilling?.month ?? new Date().getMonth() + 1,
    subtotal: 0,
    tax_percentage: invoiceDefaults?.default_tax_percentage ?? 0,
    tax_amount: 0,
    discount_amount: 0,
    total_amount: 0,
    invoice_date: todayISO(),
    due_date: isoDaysFromNow(paymentTermsDays),
    description: '',
    notes: '',
    line_items: [{ description: '', quantity: 1, unit_price: 0 }],
  });

  const [servicesLoading, setServicesLoading] = useState(false);

  const applyItems = (items: InvoiceLineItemInput[]) => {
    const totals = computeInvoiceTotals(items, data.tax_percentage, data.discount_amount);
    setData((current) => ({
      ...current,
      line_items: items,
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

  const handleTaxChange = (value: string) => {
    const tax = Number(value) || 0;
    const totals = computeInvoiceTotals(data.line_items, tax, data.discount_amount);
    setData((current) => ({
      ...current,
      tax_percentage: tax,
      tax_amount: totals.tax_amount,
      total_amount: totals.total_amount,
    }));
  };

  const handleDiscountChange = (value: string) => {
    const discount = Number(value) || 0;
    const totals = computeInvoiceTotals(data.line_items, data.tax_percentage, discount);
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
    <Modal show={open} onClose={onClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">New Invoice</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </div>
      <form onSubmit={handleSubmit} className="px-6 py-4 bg-white dark:bg-gray-800 space-y-6">
        <div className="grid lg:grid-cols-[2fr,1fr] gap-6">
          <div className="space-y-6">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 space-y-4 bg-white dark:bg-gray-900">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Invoice Number</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      value={data.invoice_number}
                      onChange={(e) => setData('invoice_number', e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                    />
                    <button
                      type="button"
                      onClick={fetchNextNumber}
                      className="px-3 py-2 rounded-lg border text-sm bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-200 dark:border-emerald-800 dark:hover:bg-emerald-900/40"
                      title="Auto-generate"
                    >
                      Auto
                    </button>
                  </div>
                  {errors.invoice_number && <p className="text-xs text-red-600 mt-1">{errors.invoice_number}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Client *</label>
                  <select
                    value={String(data.client_id || '')}
                    onChange={(e) => handleClientSelect(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select client</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.client_id && <p className="text-xs text-red-600 mt-1">{errors.client_id}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Client Name *</label>
                  <input
                    required
                    value={data.client_name}
                    onChange={(e) => setData('client_name', e.target.value)}
                    className={inputClass}
                  />
                  {errors.client_name && <p className="text-xs text-red-600 mt-1">{errors.client_name}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Client Email</label>
                  <input
                    type="email"
                    value={data.client_email}
                    onChange={(e) => setData('client_email', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Invoice Date *</label>
                  <input
                    type="date"
                    required
                    value={data.invoice_date}
                    onChange={(e) => setData('invoice_date', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={data.due_date}
                    onChange={(e) => setData('due_date', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Billing Year *</label>
                  <input
                    type="number"
                    min={2000}
                    max={2100}
                    value={data.billing_year}
                    onChange={(e) => setData('billing_year', Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Billing Month *</label>
                  <select
                    value={data.billing_month}
                    onChange={(e) => setData('billing_month', Number(e.target.value))}
                    className={inputClass}
                  >
                    {MONTH_NAMES.map((month, i) => (
                      <option key={month} value={i + 1}>
                        {month}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <LineItemsEditor
              items={data.line_items}
              onChange={applyItems}
              onLoadClientServices={loadClientServices}
              canLoadClientServices={Boolean(data.client_id)}
              loadingServices={servicesLoading}
            />

            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 space-y-3 bg-white dark:bg-gray-900">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">Subtotal</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  {formatCurrencyMWK(data.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600 dark:text-gray-300">Tax (%)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={data.tax_percentage}
                    onChange={(e) => handleTaxChange(e.target.value)}
                    className="w-24 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  {formatCurrencyMWK(data.tax_amount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-600 dark:text-gray-300">Discount</span>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={data.discount_amount}
                    onChange={(e) => handleDiscountChange(e.target.value)}
                    className="w-32 px-2 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100"
                  />
                </div>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  - {formatCurrencyMWK(data.discount_amount)}
                </span>
              </div>
              <div className="flex justify-between items-center border-t pt-4 text-lg font-bold">
                <span className="text-gray-900 dark:text-gray-100">Total Due</span>
                <span className="text-coin-700 dark:text-coin-200">{formatCurrencyMWK(data.total_amount)}</span>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 bg-white dark:bg-gray-900">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
              <textarea
                rows={4}
                value={data.notes}
                onChange={(e) => setData('notes', e.target.value)}
                className={inputClass}
                placeholder="Add payment terms or notes"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing}
                className="flex-1 px-4 py-3 rounded-xl bg-coin-700 text-white hover:bg-coin-600 disabled:opacity-60"
              >
                {processing ? 'Saving…' : 'Save Invoice'}
              </button>
            </div>
          </aside>
        </div>
      </form>
    </Modal>
  );
}
