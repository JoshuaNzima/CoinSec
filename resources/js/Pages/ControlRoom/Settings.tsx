import React from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import type { PageProps, User } from '@/types';

interface SettingsProps {
  auth?: { user?: User };
  settings?: { showCountsOverlay: boolean; scaleByRequired: boolean };
}

const defaultSettings = {
  showCountsOverlay: true,
  scaleByRequired: true,
};

export default function Settings({ auth, settings }: SettingsProps) {
  const { flash } = usePage<PageProps>().props;
  const { data, setData, post, processing, errors } = useForm({
    showCountsOverlay: settings?.showCountsOverlay ?? defaultSettings.showCountsOverlay,
    scaleByRequired: settings?.scaleByRequired ?? defaultSettings.scaleByRequired,
  });

  const handleSave = () => {
    post(safeRoute('control-room.settings.update'), { preserveScroll: true });
  };

  const resetDefaults = () => {
    setData(defaultSettings);
  };

  return (
    <AuthenticatedLayout header="Control Room Settings" user={auth?.user}>
      <Head title="Control Room Settings" />

      <PageContainer>
        <PageHeader
          title="Control Room Settings"
          description="Configure your monitoring map and notification preferences."
          actions={
            <Button onClick={handleSave} disabled={processing} className="gap-2">
              <IconMapper
                name={processing ? 'Loader2' : 'Save'}
                size={16}
                className={processing ? 'animate-spin' : ''}
              />
              {processing ? 'Saving...' : 'Save changes'}
            </Button>
          }
        />

        {flash?.success && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-900/30 dark:text-green-300"
          >
            {flash.success}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="Map" size={20} className="text-coin-500" />
              Monitoring map
            </CardTitle>
            <CardDescription>Choose how guard coverage is displayed on the live monitoring map.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              htmlFor="show-counts-overlay"
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block font-medium text-gray-900 dark:text-gray-100">
                  Show coverage counts on site pins
                </span>
                <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                  Display the on-duty and required guard counts over each site pin.
                </span>
              </span>
              <input
                id="show-counts-overlay"
                type="checkbox"
                checked={data.showCountsOverlay}
                onChange={(event) => setData('showCountsOverlay', event.target.checked)}
                className="h-5 w-5 shrink-0 rounded border-gray-300 text-coin-600 focus:ring-2 focus:ring-coin-500 dark:border-gray-700"
              />
            </label>
            {errors.showCountsOverlay && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.showCountsOverlay}</p>
            )}

            <label
              htmlFor="scale-by-required"
              className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0">
                <span className="block font-medium text-gray-900 dark:text-gray-100">
                  Scale pin size by required guards
                </span>
                <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                  Make pins larger for sites with higher guard requirements.
                </span>
              </span>
              <input
                id="scale-by-required"
                type="checkbox"
                checked={data.scaleByRequired}
                onChange={(event) => setData('scaleByRequired', event.target.checked)}
                className="h-5 w-5 shrink-0 rounded border-gray-300 text-coin-600 focus:ring-2 focus:ring-coin-500 dark:border-gray-700"
              />
            </label>
            {errors.scaleByRequired && (
              <p className="text-sm text-red-600 dark:text-red-400">{errors.scaleByRequired}</p>
            )}

            <Button type="button" variant="outline" onClick={resetDefaults} disabled={processing}>
              Restore map defaults
            </Button>
          </CardContent>
        </Card>

        <PushNotificationSettings />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
