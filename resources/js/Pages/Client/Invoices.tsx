import React, { useState, useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import { StatusBadge } from '@/Pages/Client/Partials/ClientStatusBadges';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

// ─── PayChangu Inline Checkout type declaration ───
declare global {
  interface Window {
    PaychanguCheckout?: (config: PayChanguCheckoutConfig) => void;
  }
}

interface PayChanguCheckoutConfig {
  public_key: string;
  tx_ref: string;
  amount: number;
  currency: string;
  callback_url: string;
  return_url: string;
  customer: {
    email: string;
    first_name: string;
    last_name: string;
  };
  customization: {
    title: string;
    description: string;
  };
  meta?: Record<string, unknown>;
}

interface PayChanguConfig {
  enabled: boolean;
  public_key: string;
  callback_url: string;
  return_url: string;
}

const PAYCHANGU_INLINE_SCRIPT_URL = 'https://in.paychangu.com/js/popup.js';

function loadPayChanguScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.PaychanguCheckout) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${PAYCHANGU_INLINE_SCRIPT_URL}"]`);
    if (existing) {
      // If the script already finished loading (e.g. injected by the effect below),
      // resolve immediately instead of waiting on a 'load' event that may never fire again.
      if (existing.dataset.loaded === 'true' || window.PaychanguCheckout) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => {
        existing.dataset.loaded = 'true';
        resolve();
      });
      existing.addEventListener('error', () => reject(new Error('Failed to load PayChangu script')));
      return;
    }

    const script = document.createElement('script');
    script.src = PAYCHANGU_INLINE_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => reject(new Error('Failed to load PayChangu script'));
    document.body.appendChild(script);
  });
}

interface InvoicePayment {
  id: number;
  amount: number;
  payment_date: string;
  payment_method: string | null;
  reference: string | null;
  notes: string | null;
  recorded_by: { id: number; name: string } | null;
}

interface Invoice {
  id: number;
  invoice_number: string;
  total_amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  due_date: string | null;
  billing_month: number | null;
  billing_year: number | null;
  billing_period: string | null;
  paid_date?: string | null;
  created_at: string;
  payments?: InvoicePayment[];
}

interface BankDetails {
  bank_name: string;
  account_number: string;
  branch: string;
  swift_code: string;
}

interface ClientInvoicesProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
    monthly_rate: number;
  } | null;
  invoices: Invoice[];
  bankDetails?: BankDetails | null;
  paychangu?: PayChanguConfig;
  paymentSummary: {
    expected_amount: number;
    total_due: number;
    total_paid: number;
    outstanding_amount: number;
    outstanding_months: number;
    is_overdue: boolean;
  } | null;
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ClientInvoices({
  auth,
  client,
  invoices,
  bankDetails = null,
  paychangu,
  paymentSummary,
}: ClientInvoicesProps) {
  const [filter, setFilter] = useState<string>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [processingInvoiceId, setProcessingInvoiceId] = useState<number | null>(null);

  const paymentForm = useForm({
    invoice_id: null as number | null,
    amount: '',
    reference: '',
    notes: '',
  });

  // ─── Load PayChangu Inline Checkout script (once per page; keep it in the DOM) ───
  useEffect(() => {
    if (!paychangu?.enabled) return;

    const existing = document.querySelector(`script[src="${PAYCHANGU_INLINE_SCRIPT_URL}"]`);
    if (existing) return;

    const script = document.createElement('script');
    script.src = PAYCHANGU_INLINE_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
    };
    document.body.appendChild(script);
  }, [paychangu?.enabled]);

  // ─── PayChangu Inline Checkout handler ───
  const payWithPayChangu = async (invoiceId: number) => {
    if (!paychangu?.enabled) {
      alert('Payment gateway is not available. Please contact support.');
      return;
    }

    setProcessingInvoiceId(invoiceId);

    try {
      // Ensure the PayChangu inline checkout script is loaded before opening the popup
      if (!window.PaychanguCheckout) {
        await loadPayChanguScript();
      }

      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

      const response = await fetch(safeRoute('client.invoices.checkout-params'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-TOKEN': csrfToken,
          Accept: 'application/json',
        },
        body: JSON.stringify({ invoice_id: invoiceId }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.message || 'Failed to initiate payment. Please try again.');
        return;
      }

      if (!window.PaychanguCheckout) {
        throw new Error('PayChangu checkout script did not initialize');
      }

      // PayChangu's buildIframe() appends its iframe to an element with id="wrapper".
      // If that element doesn't exist, the script throws
      // "Cannot read properties of null (reading 'appendChild')".
      if (!document.getElementById('wrapper')) {
        const wrapper = document.createElement('div');
        wrapper.id = 'wrapper';
        document.body.appendChild(wrapper);
      }

      // Open the PayChangu Inline Checkout popup
      window.PaychanguCheckout({
        public_key: data.params.public_key,
        tx_ref: data.params.tx_ref,
        amount: data.params.amount,
        currency: data.params.currency,
        callback_url: data.params.callback_url,
        return_url: data.params.return_url,
        customer: data.params.customer,
        customization: data.params.customization,
        meta: data.params.meta,
      });
    } catch (error) {
      console.error('PayChangu checkout error:', error);
      alert('Failed to initiate payment. Please check your connection and try again.');
    } finally {
      setProcessingInvoiceId(null);
    }
  };

  const handleViewInvoice = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsDetailModalOpen(true);
  };

  const openPaymentModal = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    paymentForm.reset('reference', 'notes');
    paymentForm.setData({
      invoice_id: invoice.id,
      amount: String(invoice.total_amount || ''),
      reference: '',
      notes: '',
    });
    setIsDetailModalOpen(false);
    setIsPaymentModalOpen(true);
  };

  const openGeneralPaymentModal = () => {
    setSelectedInvoice(null);
    paymentForm.reset();
    paymentForm.setData({
      invoice_id: null,
      amount: paymentSummary?.outstanding_amount ? String(paymentSummary.outstanding_amount) : '',
      reference: '',
      notes: '',
    });
    setIsPaymentModalOpen(true);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    paymentForm.post(safeRoute('client.invoices.payment-intent'), {
      onSuccess: () => {
        setIsPaymentModalOpen(false);
      },
    });
  };

  const isPayable = (status: string) => !['paid', 'cancelled'].includes(status);

  const filteredInvoices = filter === 'all' ? invoices : invoices.filter((i) => i.status === filter);

  const stats = {
    total: invoices.length,
    paid: invoices.filter((i) => i.status === 'paid').length,
    outstanding: invoices.filter((i) => i.status !== 'paid').length,
    overdue: invoices.filter((i) => i.status === 'overdue').length,
  };

  if (!client) {
    return (
      <ClientLayout title="Invoices" user={auth?.user}>
        <Head title="Invoices" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  Your account is not linked to any client. Please contact support for assistance.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Invoices" user={auth?.user}>
      <Head title="Invoices" />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <ClientPageHeader
          title="Invoices & Billing"
          subtitle="View your billing history and payment status"
          icon="FileText"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Payment Summary */}
          {paymentSummary && (
            <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <IconMapper name="Wallet" size={20} />
                  Payment Summary ({new Date().getFullYear()})
                </h3>
                <div className="flex items-center gap-3">
                  <StatusBadge status={paymentSummary.is_overdue ? 'overdue' : 'paid'} />
                  <Button onClick={openGeneralPaymentModal} className="bg-amber-600 hover:bg-amber-700 text-white">
                    <IconMapper name="Landmark" size={16} className="mr-2" />
                    Bank Transfer
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Total Due</p>
                  <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                    {formatCurrencyMWK(paymentSummary.total_due)}
                  </p>
                </div>
                <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Outstanding</p>
                  <p
                    className={`text-lg sm:text-xl font-bold ${paymentSummary.outstanding_amount > 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-gray-100'}`}
                  >
                    {formatCurrencyMWK(paymentSummary.outstanding_amount)}
                  </p>
                </div>
                <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Monthly Rate</p>
                  <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">
                    {formatCurrencyMWK(client.monthly_rate)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Total Invoices</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Paid</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.paid}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Outstanding</p>
              <p className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.outstanding}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Overdue</p>
              <p className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">{stats.overdue}</p>
            </Card>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className={filter === 'all' ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              All Invoices
            </Button>
            <Button
              variant={filter === 'paid' ? 'default' : 'outline'}
              onClick={() => setFilter('paid')}
              className={filter === 'paid' ? 'bg-emerald-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              Paid
            </Button>
            <Button
              variant={filter === 'sent' ? 'default' : 'outline'}
              onClick={() => setFilter('sent')}
              className={filter === 'sent' ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              Sent
            </Button>
            <Button
              variant={filter === 'overdue' ? 'default' : 'outline'}
              onClick={() => setFilter('overdue')}
              className={filter === 'overdue' ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              Overdue
            </Button>
          </div>

          {/* Invoices Table - Desktop */}
          <Card className="hidden sm:block dark:bg-gray-800 dark:border-gray-700">
            {filteredInvoices.length === 0 ? (
              <div className="p-8 text-center">
                <IconMapper name="FileText" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <p className="text-gray-500 dark:text-gray-400">No invoices found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Invoice #
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Period
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Amount
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Due Date
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Status
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Paid Date
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-gray-500 dark:text-gray-400">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredInvoices.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer"
                        onClick={() => handleViewInvoice(invoice)}
                      >
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                          {invoice.invoice_number}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                          {invoice.billing_period ||
                            (invoice.billing_month && invoice.billing_year
                              ? `${new Date(0, invoice.billing_month - 1).toLocaleString('default', { month: 'short' })} ${invoice.billing_year}`
                              : 'N/A')}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                          {formatCurrencyMWK(invoice.total_amount)}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(invoice.due_date)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={invoice.status} />
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                          {invoice.paid_date ? formatDate(invoice.paid_date) : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isPayable(invoice.status) && paychangu?.enabled && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white"
                              disabled={processingInvoiceId === invoice.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                payWithPayChangu(invoice.id);
                              }}
                            >
                              {processingInvoiceId === invoice.id ? (
                                <span className="flex items-center gap-1.5">
                                  <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                    />
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                    />
                                  </svg>
                                  Processing…
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5">
                                  <IconMapper name="CreditCard" size={14} />
                                  Pay Online
                                </span>
                              )}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {/* Invoices List - Mobile */}
          <div className="sm:hidden space-y-3">
            {filteredInvoices.length === 0 ? (
              <Card className="p-6 text-center dark:bg-gray-800 dark:border-gray-700">
                <IconMapper name="FileText" size={32} className="mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No invoices found</p>
              </Card>
            ) : (
              filteredInvoices.map((invoice) => (
                <Card key={invoice.id} className="p-4 dark:bg-gray-800 dark:border-gray-700">
                  <div className="cursor-pointer" onClick={() => handleViewInvoice(invoice)}>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-gray-100">{invoice.invoice_number}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{invoice.billing_period || 'N/A'}</p>
                      </div>
                      <StatusBadge status={invoice.status} />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {formatCurrencyMWK(invoice.total_amount)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        Due: {formatDate(invoice.due_date)}
                      </span>
                    </div>
                  </div>

                  {/* Mobile Pay Now button */}
                  {isPayable(invoice.status) && paychangu?.enabled && (
                    <Button
                      className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white font-semibold"
                      disabled={processingInvoiceId === invoice.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        payWithPayChangu(invoice.id);
                      }}
                    >
                      {processingInvoiceId === invoice.id ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                            />
                          </svg>
                          Processing…
                        </span>
                      ) : (
                        <span className="flex items-center justify-center gap-2">
                          <IconMapper name="CreditCard" size={16} />
                          Pay with Mobile Money / Card
                        </span>
                      )}
                    </Button>
                  )}
                </Card>
              ))
            )}
          </div>

          {/* Supported Payment Methods Footer */}
          {paychangu?.enabled && (
            <div className="flex flex-wrap items-center justify-center gap-4 py-2 text-xs text-gray-400 dark:text-gray-500">
              <span>Supported payments:</span>
              <span className="font-medium text-gray-600 dark:text-gray-300">TNM Mpamba</span>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <span className="font-medium text-gray-600 dark:text-gray-300">Airtel Money</span>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <span className="font-medium text-gray-600 dark:text-gray-300">Visa / Mastercard</span>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <span className="font-medium text-gray-600 dark:text-gray-300">Bank Transfer</span>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent size="lg">
          {selectedInvoice && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <IconMapper name="FileText" size={20} className="text-red-600 dark:text-red-400" />
                  Invoice Details
                </DialogTitle>
              </DialogHeader>

              <DialogBody className="space-y-4">
                {/* Invoice Number & Status */}
                <div className="flex items-center justify-between">
                  <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{selectedInvoice.invoice_number}</p>
                  <StatusBadge status={selectedInvoice.status} />
                </div>

                {/* Amount */}
                <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Amount</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {formatCurrencyMWK(selectedInvoice.total_amount)}
                  </p>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Billing Period</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {selectedInvoice.billing_period ||
                        (selectedInvoice.billing_month && selectedInvoice.billing_year
                          ? `${new Date(0, selectedInvoice.billing_month - 1).toLocaleString('default', { month: 'long' })} ${selectedInvoice.billing_year}`
                          : 'N/A')}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Due Date</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {formatDate(selectedInvoice.due_date)}
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Created</p>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {formatDate(selectedInvoice.created_at)}
                    </p>
                  </div>
                  {selectedInvoice.paid_date && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Paid Date</p>
                      <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        {formatDate(selectedInvoice.paid_date)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Payments (display only) */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Payments</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(selectedInvoice.payments?.length ?? 0) > 0
                        ? `${selectedInvoice.payments?.length} record${(selectedInvoice.payments?.length ?? 0) === 1 ? '' : 's'}`
                        : 'No payments recorded'}
                    </p>
                  </div>

                  {(selectedInvoice.payments?.length ?? 0) > 0 ? (
                    <div className="max-h-44 overflow-y-auto pr-1">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left">
                            <th className="py-2 pr-2 text-xs font-medium text-gray-500 dark:text-gray-400">Date</th>
                            <th className="py-2 pr-2 text-xs font-medium text-gray-500 dark:text-gray-400">Method</th>
                            <th className="py-2 pr-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                              Reference
                            </th>
                            <th className="py-2 pr-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                              Recorded By
                            </th>
                            <th className="py-2 text-right pr-0 text-xs font-medium text-gray-500 dark:text-gray-400">
                              Amount
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                          {selectedInvoice.payments!.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                              <td className="py-2 pr-2 text-gray-700 dark:text-gray-300">
                                {formatDate(p.payment_date)}
                              </td>
                              <td className="py-2 pr-2 text-gray-700 dark:text-gray-300">
                                {p.payment_method ? p.payment_method.replace('_', ' ') : 'Other'}
                              </td>
                              <td className="py-2 pr-2 text-gray-700 dark:text-gray-300">{p.reference || '-'}</td>
                              <td className="py-2 pr-2 text-gray-700 dark:text-gray-300">
                                {p.recorded_by?.name || '-'}
                              </td>
                              <td className="py-2 text-right text-gray-900 dark:text-gray-100 font-semibold">
                                {formatCurrencyMWK(p.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg text-sm text-gray-600 dark:text-gray-300">
                      No payment details available for this invoice.
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3 mt-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsDetailModalOpen(false)}
                    className="flex-1 dark:border-gray-600 dark:text-gray-300"
                  >
                    Close
                  </Button>

                  {isPayable(selectedInvoice.status) && paychangu?.enabled && (
                    <Button
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      disabled={processingInvoiceId === selectedInvoice.id}
                      onClick={() => {
                        setIsDetailModalOpen(false);
                        payWithPayChangu(selectedInvoice.id);
                      }}
                    >
                      {processingInvoiceId === selectedInvoice.id ? (
                        <span className="flex items-center gap-1.5">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            />
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                            />
                          </svg>
                          Processing…
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5">
                          <IconMapper name="CreditCard" size={16} />
                          Pay Online
                        </span>
                      )}
                    </Button>
                  )}

                  {isPayable(selectedInvoice.status) && (
                    <Button
                      variant={paychangu?.enabled ? 'outline' : 'default'}
                      className={`flex-1 ${!paychangu?.enabled ? 'bg-red-600 hover:bg-red-700 text-white' : 'dark:border-gray-600 dark:text-gray-300'}`}
                      onClick={() => openPaymentModal(selectedInvoice)}
                    >
                      <IconMapper name="Landmark" size={16} className="mr-2" />
                      Bank Transfer
                    </Button>
                  )}
                </div>
              </DialogBody>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment Modal (Bank Transfer Intent) */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent size="lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
              <IconMapper name="Landmark" size={20} className="text-amber-600 dark:text-amber-400" />
              {selectedInvoice ? `Bank Transfer — ${selectedInvoice.invoice_number}` : 'Bank Transfer'}
            </DialogTitle>
          </DialogHeader>

          <DialogBody>
            {/* Bank Details */}
            {bankDetails && (
              <div className="mt-4 p-4 bg-amber-50 border-2 border-amber-200 dark:bg-amber-900/10 dark:border-amber-800 rounded-xl">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-3 flex items-center gap-2">
                  <IconMapper name="Landmark" size={16} className="text-amber-700 dark:text-amber-400" />
                  Bank Transfer Details
                </p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-2.5 bg-white dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Bank Name</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{bankDetails.bank_name}</p>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Account Number</p>
                    <p className="font-mono font-medium text-gray-900 dark:text-gray-100">
                      {bankDetails.account_number}
                    </p>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Branch</p>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{bankDetails.branch}</p>
                  </div>
                  <div className="p-2.5 bg-white dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400">SWIFT Code</p>
                    <p className="font-mono font-medium text-gray-900 dark:text-gray-100">{bankDetails.swift_code}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitPayment} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">Amount (MWK)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={paymentForm.data.amount}
                  onChange={(e) => paymentForm.setData('amount', e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                />
                {paymentForm.errors.amount && <p className="text-red-500 text-xs mt-1">{paymentForm.errors.amount}</p>}
              </div>

              <div>
                <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">
                  Payment Reference <span className="text-gray-300 dark:text-gray-600">(optional)</span>
                </label>
                <input
                  type="text"
                  value={paymentForm.data.reference}
                  onChange={(e) => paymentForm.setData('reference', e.target.value)}
                  placeholder="e.g. transfer reference or receipt number"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm"
                />
                {paymentForm.errors.reference && (
                  <p className="text-red-500 text-xs mt-1">{paymentForm.errors.reference}</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-500 dark:text-gray-400 mb-1">
                  Notes <span className="text-gray-300 dark:text-gray-600">(optional)</span>
                </label>
                <textarea
                  value={paymentForm.data.notes}
                  onChange={(e) => paymentForm.setData('notes', e.target.value)}
                  rows={3}
                  placeholder="Add any details that will help us reconcile your payment"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm resize-none"
                />
                {paymentForm.errors.notes && <p className="text-red-500 text-xs mt-1">{paymentForm.errors.notes}</p>}
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/50 rounded-lg p-3">
                Your payment intent will be recorded as a billing support ticket so our finance team can reconcile your
                transfer and update your account.
              </p>

              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="dark:border-gray-600 dark:text-gray-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={paymentForm.processing}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {paymentForm.processing ? 'Submitting...' : 'Record Payment Intent'}
                </Button>
              </div>
            </form>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </ClientLayout>
  );
}
