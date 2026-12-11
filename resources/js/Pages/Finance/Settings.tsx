import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

interface GatewayConfig {
  name: string;
  configured: boolean;
  checkout_mode: string;
  currency: string;
  public_key: string;
  has_public_key: boolean;
  base_url: string;
  webhook_url: string;
  background_verify: boolean;
}

interface Props {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
      roles: string[];
      permissions: string[];
    };
  };
  payrollDefaults: {
    guard_absence_deduction_per_day?: number;
    staff_absence_deduction_per_day?: number;
    overtime_multiplier_default?: number;
  };
  invoiceDefaults: {
    default_tax_percentage?: number;
    payment_terms_days?: number;
  };
  gateway: GatewayConfig;
}

const StatusBadge: React.FC<{ ok: boolean; okLabel: string; koLabel: string }> = ({ ok, okLabel, koLabel }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
      ok
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    }`}
  >
    {ok ? okLabel : koLabel}
  </span>
);

const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</span>
    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 break-all sm:text-right">{value}</span>
  </div>
);

export default function FinanceSettings({
  auth,
  gateway,
  payrollDefaults,
  invoiceDefaults,
}: Props) {
  const [copied, setCopied] = useState(false);
  const payrollForm = useForm({
    guard_absence_deduction_per_day: Number(payrollDefaults.guard_absence_deduction_per_day ?? 0),
    staff_absence_deduction_per_day: Number(payrollDefaults.staff_absence_deduction_per_day ?? 0),
    overtime_multiplier_default: Number(payrollDefaults.overtime_multiplier_default ?? 1.5),
  });
  const invoiceForm = useForm({
    default_tax_percentage: Number(invoiceDefaults.default_tax_percentage ?? 17.5),
    payment_terms_days: Number(invoiceDefaults.payment_terms_days ?? 30),
  });
  const copyWebhook = async () => {
    if (!gateway.webhook_url) return;
    try {
      await navigator.clipboard.writeText(gateway.webhook_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const maskKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 12) return '••••••••';
    return `${key.slice(0, 8)}••••••••${key.slice(-4)}`;
  };

  return (
    <AuthenticatedLayout header="Finance Settings" user={auth?.user}>
      <Head title="Finance Settings" />
      <PageContainer>
        <PageHeader
          title="Finance settings"
          description="Manage payroll processing defaults, invoice settings, and payment gateway configuration."
        />

        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Payroll Defaults</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Defaults used when generating payroll entries. Individual pay profiles can override these values.
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              payrollForm.post(safeRoute('finance.settings.payroll-defaults'), { preserveScroll: true });
            }}
            className="grid gap-4 sm:grid-cols-3"
          >
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Guard absence deduction per day (MWK)
              <input
                type="number"
                min="0"
                step="0.01"
                value={payrollForm.data.guard_absence_deduction_per_day}
                onChange={(event) => payrollForm.setData('guard_absence_deduction_per_day', Number(event.target.value))}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {payrollForm.errors.guard_absence_deduction_per_day && (
                <span className="mt-1 block text-xs text-red-600">
                  {payrollForm.errors.guard_absence_deduction_per_day}
                </span>
              )}
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Staff absence deduction per day (MWK)
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={payrollForm.data.staff_absence_deduction_per_day}
                onChange={(event) => payrollForm.setData('staff_absence_deduction_per_day', Number(event.target.value))}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {payrollForm.errors.staff_absence_deduction_per_day && (
                <span className="mt-1 block text-xs text-red-600">
                  {payrollForm.errors.staff_absence_deduction_per_day}
                </span>
              )}
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Legacy combined-run overtime multiplier
              <input
                type="number"
                min="1"
                max="10"
                step="0.01"
                value={payrollForm.data.overtime_multiplier_default}
                onChange={(event) => payrollForm.setData('overtime_multiplier_default', Number(event.target.value))}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {payrollForm.errors.overtime_multiplier_default && (
                <span className="mt-1 block text-xs text-red-600">
                  {payrollForm.errors.overtime_multiplier_default}
                </span>
              )}
            </label>
            <p className="sm:col-span-3 -mt-2 text-xs text-gray-500 dark:text-gray-400">
              New workbook-group runs count overtime as day-equivalent units paid at the daily rate.
            </p>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={payrollForm.processing}
                className="rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:opacity-60"
              >
                {payrollForm.processing ? 'Saving…' : 'Save payroll defaults'}
              </button>
            </div>
          </form>
        </Card>

        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Invoice Defaults</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Applied to new invoices; values can still be adjusted on each invoice.
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              invoiceForm.post(safeRoute('finance.settings.invoice-defaults'), { preserveScroll: true });
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Default standard VAT rate (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={invoiceForm.data.default_tax_percentage}
                onChange={(event) => invoiceForm.setData('default_tax_percentage', Number(event.target.value))}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {invoiceForm.errors.default_tax_percentage && (
                <span className="mt-1 block text-xs text-red-600">{invoiceForm.errors.default_tax_percentage}</span>
              )}
            </label>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Payment terms (days)
              <input
                type="number"
                min="0"
                max="365"
                step="1"
                value={invoiceForm.data.payment_terms_days}
                onChange={(event) => invoiceForm.setData('payment_terms_days', Number(event.target.value))}
                className="mt-1 w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              {invoiceForm.errors.payment_terms_days && (
                <span className="mt-1 block text-xs text-red-600">{invoiceForm.errors.payment_terms_days}</span>
              )}
            </label>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={invoiceForm.processing}
                className="rounded-md bg-coin-700 px-4 py-2 text-sm font-medium text-white hover:bg-coin-800 disabled:opacity-60"
              >
                {invoiceForm.processing ? 'Saving…' : 'Save invoice defaults'}
              </button>
            </div>
          </form>
        </Card>

        {/* Payment Gateway */}
        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                <IconMapper name="CreditCard" size={22} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{gateway.name}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Online payment gateway</p>
              </div>
            </div>
            <StatusBadge ok={gateway.configured} okLabel="Configured" koLabel="Not configured" />
          </div>

          <DetailRow label="Checkout Mode" value={gateway.checkout_mode ? gateway.checkout_mode.toUpperCase() : '—'} />
          <DetailRow label="Currency" value={gateway.currency || '—'} />
          <DetailRow label="API Base URL" value={gateway.base_url || '—'} />
          <DetailRow
            label="Public Key"
            value={
              gateway.has_public_key ? (
                <span className="font-mono text-xs flex items-center gap-2 justify-end">
                  {maskKey(gateway.public_key)}
                  <IconMapper name="Eye" size={14} />
                </span>
              ) : (
                <span className="text-red-600 dark:text-red-400">Not set</span>
              )
            }
          />
          <DetailRow
            label="Webhook URL"
            value={
              <span className="inline-flex items-center gap-2">
                <span className="font-mono text-xs">{gateway.webhook_url}</span>
                <button
                  type="button"
                  onClick={copyWebhook}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 text-xs"
                >
                  <IconMapper name="Copy" size={12} />
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </span>
            }
          />
          <DetailRow
            label="Background Verification"
            value={<StatusBadge ok={gateway.background_verify} okLabel="Scheduled (hourly)" koLabel="Disabled" />}
          />
        </Card>

        <Card className="p-6 dark:bg-gray-800 dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">Notes</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            The webhook endpoint is publicly accessible so the gateway can notify this server about payment results. All
            inbound webhooks are verified with the configured webhook secret. Secret keys are stored in the environment
            and are never exposed on this page.
          </p>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
