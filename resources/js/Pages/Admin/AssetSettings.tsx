import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:focus:border-coin-400 dark:focus:ring-coin-400';

interface Settings {
  asset_tag_prefix: string;
  vehicle_tag_prefix: string;
  service_interval_days: number;
  require_checkout_confirmation: boolean;
  [key: string]: string | number | boolean;
}

interface Props extends PageProps {
  settings: Settings;
}

export default function AssetSettings({ auth, settings }: Props) {
  const { data, setData, processing, errors } = useForm<Settings>({
    asset_tag_prefix: settings.asset_tag_prefix,
    vehicle_tag_prefix: settings.vehicle_tag_prefix,
    service_interval_days: settings.service_interval_days,
    require_checkout_confirmation: !!settings.require_checkout_confirmation,
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.post(safeRoute('assets.settings.update'), data, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Asset Settings" user={auth.user}>
      <Head title="Asset Settings" />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader
          title="Asset Settings"
          description="Configure asset tagging, service intervals and checkout controls."
        />
        {/* Push Notifications */}
        <PushNotificationSettings />

        <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Asset identification and service</CardTitle>
            </CardHeader>
            <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Asset tag prefix
                </label>
                <input
                  className={assetFieldClassName}
                  value={data.asset_tag_prefix}
                  onChange={(e) => setData('asset_tag_prefix', e.target.value)}
                />
                {errors.asset_tag_prefix && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.asset_tag_prefix}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Vehicle tag prefix
                </label>
                <input
                  className={assetFieldClassName}
                  value={data.vehicle_tag_prefix}
                  onChange={(e) => setData('vehicle_tag_prefix', e.target.value)}
                />
                {errors.vehicle_tag_prefix && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.vehicle_tag_prefix}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Service interval (days)
                </label>
                <input
                  type="number"
                  min={0}
                  className={assetFieldClassName}
                  value={data.service_interval_days}
                  onChange={(e) => setData('service_interval_days', Number(e.target.value) || 0)}
                />
                {errors.service_interval_days && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.service_interval_days}</p>
                )}
              </div>
              <div className="sm:col-span-2 flex items-center gap-3">
                <input
                  id="checkout_confirm"
                  type="checkbox"
                  checked={!!data.require_checkout_confirmation}
                  onChange={(e) => setData('require_checkout_confirmation', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-coin-600 focus:ring-2 focus:ring-coin-600 dark:text-coin-400 dark:focus:ring-coin-400"
                />
                <label htmlFor="checkout_confirm" className="text-sm text-gray-700 dark:text-gray-300">
                  Require checkout confirmation
                </label>
              </div>
            </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button type="submit" disabled={processing}>
              {processing ? 'Saving...' : 'Save settings'}
            </Button>
          </div>
        </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
