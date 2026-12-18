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
import { showAlert } from '@/Components/ui/dialog-service';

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
    proof_of_payment: null as File | null,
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
      await showAlert('Payment gateway is not available. Please contact support.');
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
        await showAlert(data.message || 'Failed to initiate payment. Please try again.');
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
      await showAlert('Failed to initiate payment. Please check your connection and try again.');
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
      proof_of_payment: null,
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
      proof_of_payment: null,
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

  const filteredInvoices =
    filter === 'all'
      ? invoices
      : filter === 'outstanding'
        ? invoices.filter((invoice) => isPayable(invoice.status))
        : invoices.filter((invoice) => invoice.status === filter);
  const outstandingInvoices = invoices
    .filter((invoice) => isPayable(invoice.status))
    .sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    });
  const featuredInvoice = invoices.find((invoice) => isPayable(invoice.status)) ?? invoices[0] ?? null;
  const overdueInvoices = invoices.filter((invoice) => invoice.status === 'overdue');
  const mobileFilter = filter === 'all' ? 'all' : filter === 'paid' ? 'paid' : 'outstanding';
  const mobileFilteredInvoices =
    mobileFilter === 'paid'
      ? invoices.filter((invoice) => invoice.status === 'paid')
      : mobileFilter === 'outstanding'
        ? outstandingInvoices
        : invoices;

  const stats = {
    total: invoices.length,
    paid: invoices.filter((i) => i.status === 'paid').length,
    outstanding: outstandingInvoices.length,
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

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="Invoices & Billing"
          subtitle="View your billing history and payment status"
          icon="FileText"
        />

        <div className="client-page-content mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {/* Desktop payment summary */}
          {paymentSummary && (
            <Card className="hidden border-red-950 bg-red-950 p-4 text-white dark:border-gray-700 dark:bg-gray-800 sm:block sm:bg-white sm:text-gray-900 sm:dark:bg-gray-800">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-base font-semibold text-white dark:text-gray-100 sm:text-lg sm:text-gray-900">
                  <IconMapper name="Wallet" size={20} />
                  Payment Summary ({new Date().getFullYear()})
                </h3>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <StatusBadge status={paymentSummary.is_overdue ? 'overdue' : 'paid'} />
                  <Button onClick={openGeneralPaymentModal} className="bg-amber-600 hover:bg-amber-700 text-white">
                    <IconMapper name="Landmark" size={16} className="mr-2" />
                    Bank Transfer
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <div className="rounded-lg bg-white/10 p-3 sm:bg-gray-50 sm:p-4 dark:sm:bg-gray-900">
                  <p className="text-xs text-red-100 dark:text-gray-400 sm:text-sm sm:text-gray-500">Total Due</p>
                  <p className="text-lg font-bold text-white dark:text-gray-100 sm:text-xl sm:text-gray-900">
                    {formatCurrencyMWK(paymentSummary.total_due)}
                  </p>
                </div>
                <div className="rounded-lg bg-white/10 p-3 sm:bg-gray-50 sm:p-4 dark:sm:bg-gray-900">
                  <p className="text-xs text-red-100 dark:text-gray-400 sm:text-sm sm:text-gray-500">Outstanding</p>
                  <p
                    className={`text-lg font-bold sm:text-xl ${paymentSummary.outstanding_amount > 0 ? 'text-amber-300 dark:text-red-400 sm:text-red-600' : 'text-white dark:text-gray-100 sm:text-gray-900'}`}
                  >
                    {formatCurrencyMWK(paymentSummary.outstanding_amount)}
                  </p>
                </div>
                <div className="rounded-lg bg-white/10 p-3 sm:bg-gray-50 sm:p-4 dark:sm:bg-gray-900">
                  <p className="text-xs text-red-100 dark:text-gray-400 sm:text-sm sm:text-gray-500">Monthly Rate</p>
                  <p className="text-lg font-bold text-white dark:text-gray-100 sm:text-xl sm:text-gray-900">
                    {formatCurrencyMWK(client.monthly_rate)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Desktop invoice stats */}
          <div className="hidden grid-cols-2 gap-3 sm:grid sm:grid-cols-4 sm:gap-4">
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

          {/* Desktop filter tabs */}
          <div className="hidden flex-wrap gap-2 sm:flex">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className={filter === 'all' ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              All Invoices
            </Button>
            <Button
              variant={filter === 'outstanding' ? 'default' : 'outline'}
              onClick={() => setFilter('outstanding')}
              className={filter === 'outstanding' ? 'bg-amber-600' : 'dark:border-gray-600 dark:text-gray-300'}
            >
              Outstanding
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

          {/* Prototype-inspired mobile payments page */}
          <div className="space-y-3.5 sm:hidden">
            <section className="rounded-2xl border border-red-900/20 bg-gradient-to-br from-red-950 via-red-900 to-rose-900 p-5 text-white shadow-lg shadow-red-950/10">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    {featuredInvoice
                      ? isPayable(featuredInvoice.status)
                        ? featuredInvoice.billing_period || 'Current invoice'
                        : 'Most recent invoice'
                      : 'Payment overview'}
                  </p>
                  <p className="mt-2 whitespace-nowrap font-display text-xl font-bold leading-tight">
                    {formatCurrencyMWK(
                      featuredInvoice && isPayable(featuredInvoice.status)
                        ? featuredInvoice.total_amount
                        : (paymentSummary?.outstanding_amount ?? 0),
                    )}
                  </p>
                </div>
                {featuredInvoice && (
                  <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold capitalize text-white">
                    {featuredInvoice.status.replace('_', ' ')}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-red-100">
                {featuredInvoice
                  ? `${featuredInvoice.invoice_number}${
                      featuredInvoice.due_date ? ` · Due ${formatDate(featuredInvoice.due_date)}` : ''
                    }`
                  : 'No invoices have been issued yet.'}
              </p>
              {featuredInvoice && isPayable(featuredInvoice.status) && (
                <div className="mt-4 grid grid-cols-1 gap-2">
                  {paychangu?.enabled && (
                    <Button
                      className="min-h-12 w-full bg-amber-500 font-semibold text-red-950 hover:bg-amber-400"
                      disabled={processingInvoiceId === featuredInvoice.id}
                      onClick={() => payWithPayChangu(featuredInvoice.id)}
                    >
                      <IconMapper name="CreditCard" size={17} className="mr-2" />
                      {processingInvoiceId === featuredInvoice.id ? 'Starting secure payment…' : 'Pay online'}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="min-h-12 w-full border-white/40 bg-white/10 font-semibold text-white hover:bg-white/20 hover:text-white"
                    onClick={() => openPaymentModal(featuredInvoice)}
                  >
                    <IconMapper name="Landmark" size={17} className="mr-2" />
                    Record a bank transfer
                  </Button>
                </div>
              )}
            </section>

            <section
              role="note"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium leading-5 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
            >
              For your security, do not hand cash to guards or staff. Use the payment options shown here.
            </section>

            <Card className="space-y-3 p-4 dark:border-gray-700 dark:bg-gray-800">
              <div>
                <h2 className="text-base font-bold text-red-950 dark:text-white">Your invoice details</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  Invoice figures and dates are shown as recorded in your account.
                </p>
              </div>
              {featuredInvoice ? (
                <div className="divide-y divide-gray-100 dark:divide-gray-700">
                  <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Invoice number</span>
                    <span className="text-right font-semibold text-gray-900 dark:text-white">
                      {featuredInvoice.invoice_number}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Billing period</span>
                    <span className="text-right font-semibold text-gray-900 dark:text-white">
                      {featuredInvoice.billing_period || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Invoice amount</span>
                    <span className="text-right font-bold text-red-800 dark:text-red-300">
                      {formatCurrencyMWK(featuredInvoice.total_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Due date</span>
                    <span className="text-right font-semibold text-gray-900 dark:text-white">
                      {formatDate(featuredInvoice.due_date)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-300">There are no invoice details to display.</p>
              )}
            </Card>

            <Card className="space-y-3 p-4 dark:border-gray-700 dark:bg-gray-800">
              <div>
                <h2 className="text-base font-bold text-red-950 dark:text-white">How to pay</h2>
                <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-gray-300">
                  Choose an available payment method. Payment records and invoice status appear in the tracker below.
                </p>
              </div>
              {paychangu?.enabled && (
                <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-700">
                  <div className="flex items-center gap-2 font-semibold text-red-950 dark:text-white">
                    <IconMapper name="CreditCard" size={18} />
                    Mobile money or card
                  </div>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    Pay securely online with TNM Mpamba, Airtel Money, Visa, or Mastercard.
                  </p>
                </div>
              )}
              <div className="rounded-xl border border-gray-200 p-3.5 dark:border-gray-700">
                <div className="flex items-center gap-2 font-semibold text-red-950 dark:text-white">
                  <IconMapper name="Landmark" size={18} />
                  Bank transfer
                </div>
                {bankDetails ? (
                  <dl className="mt-2 space-y-1.5 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-gray-600 dark:text-gray-400">Bank</dt>
                      <dd className="text-right font-medium text-gray-900 dark:text-white">{bankDetails.bank_name}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-gray-600 dark:text-gray-400">Account number</dt>
                      <dd className="text-right font-mono font-medium text-gray-900 dark:text-white">
                        {bankDetails.account_number}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-gray-600 dark:text-gray-400">Branch</dt>
                      <dd className="text-right font-medium text-gray-900 dark:text-white">{bankDetails.branch}</dd>
                    </div>
                    {bankDetails.swift_code && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-gray-600 dark:text-gray-400">SWIFT</dt>
                        <dd className="text-right font-mono font-medium text-gray-900 dark:text-white">
                          {bankDetails.swift_code}
                        </dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                    Contact support for bank account details before making a transfer.
                  </p>
                )}
                <Button
                  variant="outline"
                  className="mt-3 min-h-11 w-full dark:border-gray-600 dark:text-gray-200"
                  onClick={() => (featuredInvoice ? openPaymentModal(featuredInvoice) : openGeneralPaymentModal())}
                >
                  Record a bank transfer
                </Button>
              </div>
            </Card>

            <Card className="space-y-2.5 p-4 dark:border-gray-700 dark:bg-gray-800">
              <h2 className="text-base font-bold text-red-950 dark:text-white">Payment reminders</h2>
              {outstandingInvoices.length > 0 ? (
                <>
                  <p className="text-sm leading-5 text-gray-600 dark:text-gray-300">
                    You have {outstandingInvoices.length} unpaid invoice{outstandingInvoices.length === 1 ? '' : 's'}.
                    {overdueInvoices.length > 0
                      ? ` ${overdueInvoices.length} ${overdueInvoices.length === 1 ? 'is' : 'are'} marked overdue.`
                      : ''}
                    {paymentSummary?.is_overdue && overdueInvoices.length === 0
                      ? ' Your account summary also indicates an overdue balance.'
                      : ' Check the due dates and status in your payment tracker.'}
                  </p>
                  {outstandingInvoices[0].due_date && (
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-3 py-2.5 text-sm dark:bg-amber-950/30">
                      <span className="font-medium text-amber-950 dark:text-amber-100">
                        {outstandingInvoices[0].invoice_number}
                      </span>
                      <span className="shrink-0 text-amber-900 dark:text-amber-200">
                        Due {formatDate(outstandingInvoices[0].due_date)}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm leading-5 text-gray-600 dark:text-gray-300">
                  No unpaid invoices are currently recorded on your account.
                </p>
              )}
            </Card>

            <section className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-red-950 dark:text-white">Payment tracker</h2>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  View invoice status, due dates, and recorded payments.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-2xl border border-gray-200/80 bg-gray-100 p-1 dark:border-gray-800 dark:bg-gray-900">
                {[
                  { value: 'all', label: `All (${invoices.length})` },
                  { value: 'outstanding', label: `Unpaid (${stats.outstanding})` },
                  { value: 'paid', label: `Paid (${stats.paid})` },
                ].map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={mobileFilter === tab.value}
                    onClick={() => setFilter(tab.value)}
                    className={`min-h-11 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                      mobileFilter === tab.value
                        ? 'bg-white text-red-900 shadow-sm dark:bg-gray-700 dark:text-white'
                        : 'text-gray-600 hover:bg-white/70 hover:text-red-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {mobileFilteredInvoices.length === 0 ? (
                <Card className="p-5 text-center dark:border-gray-700 dark:bg-gray-800">
                  <IconMapper name="FileText" size={30} className="mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600 dark:text-gray-300">No invoices in this category.</p>
                </Card>
              ) : (
                <div className="space-y-2.5">
                  {mobileFilteredInvoices.map((invoice) => (
                    <Card key={invoice.id} className="overflow-hidden p-4 dark:border-gray-700 dark:bg-gray-800">
                      <button
                        type="button"
                        className="block w-full text-left"
                        onClick={() => handleViewInvoice(invoice)}
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block truncate font-bold text-red-950 dark:text-white">
                              {invoice.invoice_number}
                            </span>
                            <span className="mt-0.5 block text-xs text-gray-600 dark:text-gray-400">
                              {invoice.billing_period ||
                                (invoice.billing_month && invoice.billing_year
                                  ? `${new Date(0, invoice.billing_month - 1).toLocaleString('default', { month: 'short' })} ${invoice.billing_year}`
                                  : 'Invoice')}
                            </span>
                          </span>
                          <StatusBadge status={invoice.status} />
                        </span>
                        <span className="mt-2.5 flex items-center justify-between gap-3">
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {formatCurrencyMWK(invoice.total_amount)}
                          </span>
                          <span className="text-right text-xs text-gray-600 dark:text-gray-400">
                            {invoice.due_date ? `Due ${formatDate(invoice.due_date)}` : 'No due date listed'}
                          </span>
                        </span>
                      </button>
                      {(invoice.payments?.length ?? 0) > 0 && (
                        <p className="mt-2 border-t border-gray-100 pt-2 text-xs text-gray-600 dark:border-gray-700 dark:text-gray-400">
                          {invoice.payments?.length} recorded payment{invoice.payments?.length === 1 ? '' : 's'}
                        </p>
                      )}
                      {isPayable(invoice.status) && paychangu?.enabled && (
                        <Button
                          className="mt-3 min-h-11 w-full bg-emerald-600 font-semibold text-white hover:bg-emerald-700"
                          disabled={processingInvoiceId === invoice.id}
                          onClick={() => payWithPayChangu(invoice.id)}
                        >
                          <IconMapper name="CreditCard" size={16} className="mr-2" />
                          {processingInvoiceId === invoice.id ? 'Starting secure payment…' : 'Pay online'}
                        </Button>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </section>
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

          {/* Supported Payment Methods Footer */}
          {paychangu?.enabled && (
            <div className="hidden flex-wrap items-center justify-center gap-4 py-2 text-xs text-gray-400 dark:text-gray-500 sm:flex">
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

              <div>
                <label htmlFor="proof-of-payment" className="mb-1 block text-sm text-gray-500 dark:text-gray-400">
                  Proof of payment <span className="text-gray-300 dark:text-gray-600">(optional)</span>
                </label>
                <input
                  id="proof-of-payment"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(event) => paymentForm.setData('proof_of_payment', event.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-red-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-red-900 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:file:bg-gray-600 dark:file:text-white"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  PDF or image, up to 10 MB.
                  {paymentForm.data.proof_of_payment && ` Selected: ${paymentForm.data.proof_of_payment.name}`}
                </p>
                {paymentForm.errors.proof_of_payment && (
                  <p className="mt-1 text-xs text-red-500">{paymentForm.errors.proof_of_payment}</p>
                )}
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
