import React, { useEffect, useMemo, useState } from 'react';
import { safeRoute } from '@/utils/route';
import { assetUrl } from '@/utils/assetUrl';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatCurrencyMWK as formatCurrency } from '@/Components/format';
import { useNotification } from '@/Providers/NotificationProvider';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Table } from '@/Components/ui/table';

interface LineItem {
  description: string;
  quantity: number;
  unit_price: number;
}

interface ClientOption {
  id: number;
  name: string;
  contact_person?: string | null;
  phone?: string | null;
  email?: string | null;
  monthly_rate?: number | null;
}

interface Props {
  clients: ClientOption[];
  defaultBilling?: {
    year: number;
    month: number;
  };
}

interface FormData {
  invoice_number: string;
  client_id: number | null;
  client_name: string;
  client_email: string;
  billing_year: number;
  billing_month: number;
  subtotal: number;
  tax_percentage: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  invoice_date: string;
  due_date: string;
  description: string;
  notes: string;
  line_items: LineItem[];
}

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function CreateInvoice({ clients = [], defaultBilling }: Props) {
  const initialYear = defaultBilling?.year ?? new Date().getFullYear();
  const initialMonth = defaultBilling?.month ?? new Date().getMonth() + 1;

  const { data, setData, post, processing, errors } = useForm<FormData>({
    invoice_number: '',
    client_id: null,
    client_name: '',
    client_email: '',
    billing_year: initialYear,
    billing_month: initialMonth,
    subtotal: 0,
    tax_percentage: 0,
    tax_amount: 0,
    discount_amount: 0,
    total_amount: 0,
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    description: '',
    notes: '',
    line_items: [{ description: '', quantity: 1, unit_price: 0 }] as LineItem[],
  });

  const [lineItems, setLineItems] = useState<LineItem[]>(data.line_items);
  const [documentMode, setDocumentMode] = useState<'invoice' | 'quotation'>('invoice');
  const [loadingServices, setLoadingServices] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const { push } = useNotification();

  // Auto-generate invoice number on mount if empty
  useEffect(() => {
    if (!data.invoice_number) {
      try {
        fetch(safeRoute('finance.invoices.next-number'))
          .then((r) => r.json())
          .then((j) => {
            if (j?.invoice_number) setData('invoice_number', j.invoice_number);
          })
          .catch(() => {});
      } catch {}
    }
  }, []);

  const activeClient = useMemo(() => {
    if (!data.client_id) return null;
    return clients.find((client) => String(client.id) === String(data.client_id)) ?? null;
  }, [clients, data.client_id]);

  const addLineItem = () => {
    const newItems = [...lineItems, { description: '', quantity: 1, unit_price: 0 }];
    setLineItems(newItems);
    setData('line_items', newItems);
    updateTotals(newItems, data.tax_percentage, data.discount_amount);
  };

  const removeLineItem = (index: number) => {
    const newItems = lineItems.filter((_, i) => i !== index);
    setLineItems(newItems);
    setData('line_items', newItems);
    updateTotals(newItems, data.tax_percentage, data.discount_amount);
  };

  const updateLineItem = (index: number, field: keyof LineItem, value: number | string) => {
    const newItems = [...lineItems];
    newItems[index] = {
      ...newItems[index],
      [field]: field === 'description' ? value : Number(value) || 0,
    } as LineItem;
    setLineItems(newItems);
    setData('line_items', newItems);
    updateTotals(newItems, data.tax_percentage, data.discount_amount);
  };

  const updateTotals = (items: LineItem[], taxPercentage: number | string, discountAmount: number | string) => {
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
    const taxAmount = subtotal * ((Number(taxPercentage) || 0) / 100);
    const total = subtotal + taxAmount - (Number(discountAmount) || 0);

    setData('subtotal', subtotal);
    setData('tax_amount', taxAmount);
    setData('total_amount', total);
  };

  const handleClientChange = (value: string) => {
    const clientId = value ? Number(value) : null;
    setData('client_id', clientId);
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      setData('client_name', client.name);
      setData('client_email', client.email ?? '');
    } else {
      setData('client_name', '');
      setData('client_email', '');
    }
  };

  const handleTaxChange = (value: string) => {
    const tax = Number(value) || 0;
    setData('tax_percentage', tax);
    updateTotals(lineItems, tax, data.discount_amount);
  };

  const handleDiscountChange = (value: string) => {
    const discount = Number(value) || 0;
    setData('discount_amount', discount);
    updateTotals(lineItems, data.tax_percentage, discount);
  };

  const regenerateNumber = () => {
    try {
      fetch(safeRoute('finance.invoices.next-number'))
        .then((r) => r.json())
        .then((j) => {
          if (j?.invoice_number) setData('invoice_number', j.invoice_number);
        })
        .catch(() => {});
    } catch {}
  };

  const loadServiceLineItems = async () => {
    if (!data.client_id) return;
    try {
      setLoadingServices(true);
      setServiceError(null);
      const url = `${safeRoute('finance.invoices.service-line-items')}?client_id=${data.client_id}`;
      const res = await fetch(url);
      const json = await res.json();
      if (Array.isArray(json?.items)) {
        setLineItems(json.items as LineItem[]);
        setData('line_items', json.items as LineItem[]);
        updateTotals(json.items as LineItem[], data.tax_percentage, data.discount_amount);
        if ((json.items as LineItem[]).filter((i) => i.description).length === 0) {
          push('No active services found for this client', 'info');
        } else {
          push('Loaded services for client', 'success');
        }
      }
    } catch (e) {
      setServiceError('Failed to load services. Please try again.');
      push('Failed to load services', 'error');
    } finally {
      setLoadingServices(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('finance.invoices.store'));
  };

  const resetItems = () => {
    const items: LineItem[] = [{ description: '', quantity: 1, unit_price: 0 }];
    setLineItems(items);
    setData('line_items', items);
    updateTotals(items, data.tax_percentage, data.discount_amount);
  };

  const hasValidItem = useMemo(
    () => lineItems.some((i) => (i.description || '').trim().length > 0 && (i.quantity ?? 0) > 0),
    [lineItems],
  );

  return (
    <AuthenticatedLayout header="Create Invoice">
      <Head title="Create Invoice" />
      <PageContainer>
        <PageHeader
          title={`Create ${documentMode === 'invoice' ? 'invoice' : 'quotation'}`}
          description="Add client, billing, and line item details."
          actions={
            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto">
              {(['invoice', 'quotation'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDocumentMode(mode)}
                  aria-pressed={documentMode === mode}
                  className={`min-h-10 rounded-md border px-4 py-2 text-sm font-medium ${
                    documentMode === mode
                      ? 'bg-coin-700 text-white border-coin-800 dark:bg-coin-600'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {mode === 'invoice' ? 'Invoice Mode' : 'Quotation Mode'}
                </button>
              ))}
            </div>
          }
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid lg:grid-cols-[2fr,1fr] gap-6">
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Invoice Number *</label>
                    <div className="mt-1 flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={data.invoice_number}
                        onChange={(e) => setData('invoice_number', e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                        placeholder="INV-202511-0001"
                      />
                      <button
                        type="button"
                        onClick={regenerateNumber}
                        className="w-full sm:w-auto px-3 py-2 rounded-lg border text-sm bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                        title="Auto-generate"
                      >
                        Auto
                      </button>
                    </div>
                    {errors.invoice_number && <p className="mt-1 text-xs text-red-600">{errors.invoice_number}</p>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Client *</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={data.client_id ?? ''}
                        onChange={(e) => handleClientChange(e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                      >
                        <option value="">Select client</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={loadServiceLineItems}
                        disabled={!data.client_id}
                        className="w-full sm:w-auto px-3 py-2 rounded-lg border text-sm bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 disabled:opacity-50 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                        title="Load line items from client services"
                      >
                        Load Services
                      </button>
                    </div>
                    {errors.client_id && <p className="mt-1 text-xs text-red-600">{errors.client_id}</p>}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Client Name *</label>
                    <input
                      type="text"
                      required
                      value={data.client_name}
                      onChange={(e) => setData('client_name', e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                    {errors.client_name && <p className="mt-1 text-xs text-red-600">{errors.client_name}</p>}
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Client Email</label>
                    <input
                      type="email"
                      value={data.client_email}
                      onChange={(e) => setData('client_email', e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Invoice Date *</label>
                    <input
                      type="date"
                      required
                      value={data.invoice_date}
                      onChange={(e) => setData('invoice_date', e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Due Date *</label>
                    <input
                      type="date"
                      required
                      value={data.due_date}
                      onChange={(e) => setData('due_date', e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Billing Year *</label>
                    <input
                      type="number"
                      min={2000}
                      max={2100}
                      value={data.billing_year}
                      onChange={(e) => setData('billing_year', Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Billing Month *</label>
                    <select
                      value={data.billing_month}
                      onChange={(e) => setData('billing_month', Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                    >
                      {months.map((label, index) => (
                        <option key={label} value={index + 1}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {activeClient && (
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-4 text-sm text-gray-600 dark:text-gray-300">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">Client Snapshot</p>
                  <p>{activeClient.contact_person}</p>
                  <p>{activeClient.phone ?? 'No phone on file'}</p>
                  <p>{activeClient.email ?? 'No email on file'}</p>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    Monthly rate:{' '}
                    {activeClient.monthly_rate ? `MWK ${activeClient.monthly_rate.toLocaleString()}` : '—'}
                  </p>
                </div>
              )}

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Line Items</h2>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="w-full sm:w-auto px-3 py-1.5 bg-coin-600 text-white rounded-full text-sm hover:bg-coin-700"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={loadServiceLineItems}
                    disabled={!data.client_id || loadingServices}
                    className={`w-full sm:w-auto px-3 py-2 rounded-lg border text-sm ${loadingServices ? 'opacity-60 cursor-not-allowed' : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'}`}
                    title="Load line items from client services"
                  >
                    {loadingServices ? 'Loading…' : 'Load Services'}
                  </button>
                  <button
                    type="button"
                    onClick={resetItems}
                    className="w-full sm:w-auto px-3 py-2 rounded-lg border text-sm bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Reset
                  </button>
                  {serviceError && <span className="text-sm text-red-600 dark:text-red-400">{serviceError}</span>}
                </div>

                <div className="overflow-x-auto">
                  <Table className="min-w-[820px]">
                    <thead className="bg-gray-50 dark:bg-gray-950 border-y border-gray-200 dark:border-gray-800">
                      <tr>
                        <th className="px-4 py-2 text-left font-semibold text-gray-700 dark:text-gray-200">
                          Description
                        </th>
                        <th className="px-4 py-2 text-right w-24 font-semibold text-gray-700 dark:text-gray-200">
                          Qty
                        </th>
                        <th className="px-4 py-2 text-right w-32 font-semibold text-gray-700 dark:text-gray-200">
                          Unit Price
                        </th>
                        <th className="px-4 py-2 text-right w-32 font-semibold text-gray-700 dark:text-gray-200">
                          Total
                        </th>
                        <th className="px-4 py-2 text-center w-16 font-semibold text-gray-700 dark:text-gray-200">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                      {lineItems.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-coin-500"
                              placeholder="Describe the service or product"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateLineItem(index, 'quantity', Number(e.target.value) || 1)}
                              className="w-full px-2 py-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded text-right"
                            />
                          </td>
                          <td className="px-4 py-2 text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_price}
                              onChange={(e) => updateLineItem(index, 'unit_price', Number(e.target.value) || 0)}
                              className="w-full px-2 py-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded text-right"
                            />
                          </td>
                          <td className="px-4 py-2 text-right font-semibold text-gray-900 dark:text-gray-100">
                            {formatCurrency(item.quantity * item.unit_price)}
                          </td>
                          <td className="px-4 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeLineItem(index)}
                              className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-xs font-medium"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-300">Subtotal</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {formatCurrency(Number(data.subtotal))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600 dark:text-gray-300">Tax (%)</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={data.tax_percentage}
                      onChange={(e) => handleTaxChange(e.target.value)}
                      className="w-24 px-2 py-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded"
                    />
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {formatCurrency(Number(data.tax_amount))}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-600 dark:text-gray-300">Discount</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={data.discount_amount}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                      className="w-32 px-2 py-1 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded"
                    />
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    - {formatCurrency(Number(data.discount_amount))}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-gray-200 dark:border-gray-800 pt-4 text-lg font-bold">
                  <span className="text-gray-900 dark:text-gray-100">Total Due</span>
                  <span className="text-coin-700 dark:text-coin-200">{formatCurrency(Number(data.total_amount))}</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6 space-y-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">Notes / Payment Terms</label>
                <textarea
                  rows={4}
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-coin-500"
                  placeholder="Add any additional notes, terms, or instructions for the client"
                />
              </div>
            </div>

            <aside className="space-y-6">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Preview</span>
                  <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                    {documentMode}
                  </span>
                </div>
                <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-sm space-y-3">
                  {/* Brand header */}
                  <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
                    <img
                      src={assetUrl('images/coin-logo.png')}
                      alt="Logo"
                      className="h-8 w-auto"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                    <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {import.meta.env.VITE_APP_NAME || 'Coin Security'}
                    </div>
                  </div>
                  <div>
                    <p className="text-gray-500 dark:text-gray-400">Recipient</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{data.client_name || '—'}</p>
                    <p className="text-gray-500 dark:text-gray-400">{data.client_email || 'No email provided'}</p>
                  </div>
                  <div className="flex justify-between text-gray-600 dark:text-gray-300 text-xs border-t border-gray-200 dark:border-gray-800 pt-3">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">Invoice Date</p>
                      <p>{data.invoice_date}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">Due Date</p>
                      <p>{data.due_date}</p>
                    </div>
                  </div>
                  <div className="border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 p-3 text-xs space-y-1 text-gray-700 dark:text-gray-200">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatCurrency(Number(data.subtotal))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax</span>
                      <span>{formatCurrency(Number(data.tax_amount))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Discount</span>
                      <span>- {formatCurrency(Number(data.discount_amount))}</span>
                    </div>
                    <div className="flex justify-between font-semibold border-t border-gray-200 dark:border-gray-700 pt-2">
                      <span>Total</span>
                      <span>{formatCurrency(Number(data.total_amount))}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow p-6 space-y-3">
                <button
                  type="submit"
                  disabled={processing || !hasValidItem}
                  className="w-full px-4 py-3 bg-coin-700 text-white rounded-xl font-semibold hover:bg-coin-600 disabled:bg-gray-400 dark:disabled:bg-gray-700"
                >
                  {processing
                    ? 'Saving...'
                    : !hasValidItem
                      ? 'Add a line item to save'
                      : `Save ${documentMode === 'invoice' ? 'Invoice' : 'Quotation'}`}
                </button>
                <a
                  href={safeRoute('finance.invoices.index')}
                  className="w-full inline-flex justify-center px-4 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-xl font-semibold hover:bg-gray-200 dark:hover:bg-gray-700"
                >
                  Cancel
                </a>
              </div>
            </aside>
          </div>
        </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
