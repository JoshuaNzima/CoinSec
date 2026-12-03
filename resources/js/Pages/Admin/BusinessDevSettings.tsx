import React, { useRef, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import type { PageProps } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';


/** The stored defaults this page edits. */
interface BusinessDevSettingsData {
  default_event_status: string;
  default_billing_type: string;
  k9_default_units: number;
  invoice_tax_percentage: number;
  invoice_due_days: number;
}

interface Signatory {
  name: string;
  designation: string;
  signature_path: string;
}

interface BusinessDevSettingsProps {
  settings: BusinessDevSettingsData;
  signatory: Signatory;
  options: { statuses: string[]; billing_types: string[] };
}

type Props = PageProps & BusinessDevSettingsProps;

export default function BusinessDevSettings() {
  const { auth, settings, signatory, options } = usePage<Props>().props;

  const { data, setData, post, processing, errors } = useForm<BusinessDevSettingsData>({
    default_event_status: settings.default_event_status,
    default_billing_type: settings.default_billing_type,
    k9_default_units: settings.k9_default_units,
    invoice_tax_percentage: settings.invoice_tax_percentage,
    invoice_due_days: settings.invoice_due_days,
  });

  const signatoryForm = useForm<{
    name: string;
    designation: string;
    signature_data: string;
  }>({
    name: signatory.name,
    designation: signatory.designation,
    signature_data: '',
  });

  const signatureInputRef = useRef<HTMLInputElement>(null);
  const [signaturePreview, setSignaturePreview] = useState<string>('');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // The form's own submit carries `data` with the type it was declared with,
    // so the payload never has to be loosened to reach the router.
    post(safeRoute('admin.business-dev.settings.update'), { preserveScroll: true });
  };

  const onSignatureSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setSignaturePreview(dataUrl);
      signatoryForm.setData('signature_data', dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const onSubmitSignatory = (e: React.FormEvent) => {
    e.preventDefault();
    router.post(safeRoute('admin.business-dev.settings.signatory.update'), signatoryForm.data, {
      preserveScroll: true,
    });
  };

  return (
    <AuthenticatedLayout header="Business Dev Settings" user={auth.user}>
      <Head title="Business Dev Settings" />
      <PageContainer className="mx-auto max-w-4xl">
        <PageHeader
          title="Business development settings"
          description="Manage event defaults and the authorised contract signatory."
        />
        <PushNotificationSettings />

          <form onSubmit={onSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Event and invoice defaults</CardTitle>
                <CardDescription>Applied to new client events and generated invoices.</CardDescription>
              </CardHeader>
              <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Default event status
                  </label>
                  <select
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={data.default_event_status}
                    onChange={(e) => setData('default_event_status', e.target.value)}
                  >
                    {options.statuses.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.default_event_status && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.default_event_status}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Default billing type
                  </label>
                  <select
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={data.default_billing_type}
                    onChange={(e) => setData('default_billing_type', e.target.value)}
                  >
                    {options.billing_types.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt}
                      </option>
                    ))}
                  </select>
                  {errors.default_billing_type && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.default_billing_type}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Default K9 units
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={data.k9_default_units}
                    onChange={(e) => setData('k9_default_units', Number(e.target.value) || 0)}
                  />
                  {errors.k9_default_units && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.k9_default_units}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Invoice tax (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={data.invoice_tax_percentage}
                    onChange={(e) => setData('invoice_tax_percentage', Number(e.target.value) || 0)}
                  />
                  {errors.invoice_tax_percentage && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.invoice_tax_percentage}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Invoice due days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={data.invoice_due_days}
                    onChange={(e) => setData('invoice_due_days', Number(e.target.value) || 30)}
                  />
                  {errors.invoice_due_days && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.invoice_due_days}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
            <div className="flex justify-end">
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving…' : 'Save settings'}
            </Button>
            </div>
          </form>

          {/* CoinSec Contract Signatory */}
          <form onSubmit={onSubmitSignatory} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Contract signatory</CardTitle>
              <CardDescription>
              The Coin Security Services representative who signs client contracts. This name, title and signature
              appear on the “For, Coin Security Services.” line of every contract, dated with the day the client was
              created.
              </CardDescription>
            </CardHeader>
            <CardContent>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Signatory name
                  </label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={signatoryForm.data.name}
                    onChange={(e) => signatoryForm.setData('name', e.target.value)}
                    placeholder="e.g. Jane Msiska"
                  />
                  {signatoryForm.errors.name && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{signatoryForm.errors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Designation</label>
                  <input
                    type="text"
                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2"
                    value={signatoryForm.data.designation}
                    onChange={(e) => signatoryForm.setData('designation', e.target.value)}
                    placeholder="e.g. Managing Director"
                  />
                  {signatoryForm.errors.designation && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{signatoryForm.errors.designation}</p>
                  )}
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Signatory signature
                </label>
                <input
                  ref={signatureInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={onSignatureSelected}
                />

                {!signaturePreview && !signatory.signature_path && (
                  <button
                    type="button"
                    onClick={() => signatureInputRef.current?.click()}
                    className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    Upload signature image
                  </button>
                )}

                {(signaturePreview || signatory.signature_path) && (
                  <div className="flex items-start gap-4">
                    <div className="rounded-md border border-gray-200 bg-white p-2 dark:border-gray-700 dark:bg-gray-900">
                      {signaturePreview ? (
                        <img src={signaturePreview} alt="New signatory signature" className="h-16 w-auto" />
                      ) : (
                        <img
                          src={
                            safeRoute('admin.business-dev.settings.signature') +
                            '?path=' +
                            encodeURIComponent(signatory.signature_path)
                          }
                          alt="Current signatory signature"
                          className="h-16 w-auto"
                        />
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => signatureInputRef.current?.click()}
                        className="text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                      >
                        {signaturePreview ? 'Choose different image' : 'Replace image'}
                      </button>
                      {signaturePreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setSignaturePreview('');
                            signatoryForm.setData('signature_data', '');
                          }}
                          className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {signatoryForm.errors.signature_data && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{signatoryForm.errors.signature_data}</p>
                )}
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  PNG, JPG or WebP. A transparent/white background works best — the image is placed directly on the
                  contract’s sign line.
                </p>
              </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={signatoryForm.processing}>
                {signatoryForm.processing ? 'Saving…' : 'Save signatory'}
              </Button>
            </div>
          </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
