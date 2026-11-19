import React, { useState } from 'react';
import { safeRoute } from '@/utils/route';
import { useForm } from '@inertiajs/react';
import Modal from '@/Components/Modal';
import { formatCurrencyMWK } from '@/Components/format';
import type { ClientServicesItem, InvoiceLineItemInput } from './types';
import { computeInvoiceTotals } from './invoiceTotals';
import LineItemsEditor from './LineItemsEditor';

export interface InvoiceForEdit {
  id: number;
  invoice_number: string;
  client_id?: number | null;
  client_name: string;
  client_email?: string | null;
  subtotal: number | string;
  tax_percentage?: number | string | null;
  tax_amount?: number | string | null;
  discount_amount?: number | string | null;
  total_amount: number | string;
  invoice_date?: string | null;
  due_date?: string | null;
  description?: string | null;
  notes?: string | null;
  lineItems?: InvoiceLineItemInput[];
}

interface Props {
  open: boolean;
  onClose: () => void;
  invoice: InvoiceForEdit;
}

interface EditFormData {
  client_id: number | '';
  client_name: string;
  client_email: string;
  subtotal: number;
  tax_percentage: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  invoice_date: string;
  due_date: string;
  description: string;
  notes: string;
  line_items: InvoiceLineItemInput[];
}

const inputClass =
  'mt-1 w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100';

function toDateInput(value?: string | null): string {
  return (value || '').slice(0, 10);
}

function mapLineItems(invoice: InvoiceForEdit): InvoiceLineItemInput[] {
  return (invoice.lineItems || []).map((item) => ({
    id: item.id,
    description: item.description,
    quantity: Number(item.quantity) || 0,
    unit_price: Number(item.unit_price) || 0,
  }));
}

export default function EditInvoiceModal({ open, onClose, invoice }: Props) {
  const { data, setData, put, processing, errors } = useForm<EditFormData>({
    client_id: invoice.client_id ? Number(invoice.client_id) : '',
    client_name: invoice.client_name || '',
    client_email: invoice.client_email || '',
    subtotal: Number(invoice.subtotal) || 0,
    tax_percentage: Number(invoice.tax_percentage ?? 0),
    tax_amount: Number(invoice.tax_amount ?? 0),
    discount_amount: Number(invoice.discount_amount ?? 0),
    total_amount: Number(invoice.total_amount ?? 0),
    invoice_date: toDateInput(invoice.invoice_date),
    due_date: toDateInput(invoice.due_date),
    description: invoice.description || '',
    notes: invoice.notes || '',
    line_items: mapLineItems(invoice),
  });

  const [servicesLoading, setServicesLoading] = useState(false);

  const applyTotals = (items: InvoiceLineItemInput[], tax: number, discount: number) => {
    const totals = computeInvoiceTotals(items, tax, discount);
    setData((current) => ({
      ...current,
      line_items: items,
      subtotal: totals.subtotal,
      tax_amount: totals.tax_amount,
      total_amount: totals.total_amount,
    }));
  };

  const applyItems = (items: InvoiceLineItemInput[]) => {
    applyTotals(items, data.tax_percentage, data.discount_amount);
  };

  const loadClientServices = async () => {
    const clientId = Number(data.client_id || invoice.client_id || 0);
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
    put(safeRoute('finance.invoices.update', invoice.id), {
      onSuccess: () => onClose(),
    });
  };

  return (
    <Modal show={open} onClose={onClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-800">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Edit Invoice {invoice.invoice_number}
        </h2>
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
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 space-y-4 bg-white dark:bg-gray-900">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          </div>
        </div>

        <LineItemsEditor
          items={data.line_items}
          onChange={applyItems}
          onLoadClientServices={loadClientServices}
          canLoadClientServices={Boolean(data.client_id || invoice.client_id)}
          loadingServices={servicesLoading}
        />

        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 shadow p-6 space-y-3 bg-white dark:bg-gray-900">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-300">Subtotal</span>
            <span className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrencyMWK(data.subtotal)}</span>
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
            <span className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrencyMWK(data.tax_amount)}</span>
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
            {processing ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
