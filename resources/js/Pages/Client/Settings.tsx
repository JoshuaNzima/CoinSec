import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface Settings {
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  incident_alerts: boolean;
  invoice_reminders: boolean;
  report_notifications: boolean;
  language: string;
  timezone: string;
  date_format: string;
}

interface Client {
  id: number;
  name: string;
}

interface ClientSettingsProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
      phone?: string;
    };
  };
  client: Client | null;
  settings: Settings;
}

export default function ClientSettings({ auth, client, settings }: ClientSettingsProps) {
  const [form, setForm] = useState<Settings>(settings);
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setLoadingState = (key: string, value: boolean) => {
    setLoading((prev) => ({ ...prev, [key]: value }));
  };

  const setErrorState = (key: string, value: string) => {
    setErrors((prev) => ({ ...prev, [key]: value }));
    if (value) setTimeout(() => setErrors((prev) => ({ ...prev, [key]: '' })), 5000);
  };

  const handleToggle = (key: keyof Settings) => {
    const newValue = !form[key];
    setForm((prev) => ({ ...prev, [key]: newValue }));

    // Auto-save on toggle
    setLoadingState(key, true);
    setErrorState(key, '');

    router.put(
      safeRoute('client.settings.update'),
      { [key]: newValue },
      {
        preserveScroll: true,
        onFinish: () => setLoadingState(key, false),
        onError: (errs) => setErrorState(key, Object.values(errs)[0] || 'Failed to update'),
      },
    );
  };

  const handleSelectChange = (key: keyof Settings, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));

    // Auto-save on change
    setLoadingState(key, true);
    setErrorState(key, '');

    router.put(
      safeRoute('client.settings.update'),
      { [key]: value },
      {
        preserveScroll: true,
        onFinish: () => setLoadingState(key, false),
        onError: (errs) => setErrorState(key, Object.values(errs)[0] || 'Failed to update'),
      },
    );
  };

  const ToggleSwitch: React.FC<{
    label: string;
    description: string;
    field: keyof Settings;
    icon: string;
  }> = ({ label, description, field, icon }) => (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200/70 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900 sm:p-4">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg shrink-0">
          <IconMapper name={icon} size={18} className="text-red-600 dark:text-red-400" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{label}</p>
          <p className="text-xs leading-4 text-gray-500 dark:text-gray-400">{description}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => handleToggle(field)}
        disabled={loading[field]}
        aria-label={`${label} ${form[field] ? 'enabled' : 'disabled'}`}
        aria-pressed={Boolean(form[field])}
        className={`relative inline-flex h-11 w-12 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 ${
          loading[field] ? 'cursor-not-allowed opacity-60' : ''
        }`}
      >
        <span
          className={`flex h-7 w-12 items-center rounded-full px-1 transition-colors ${
            form[field] ? 'justify-end bg-red-600' : 'justify-start bg-gray-300 dark:bg-gray-600'
          }`}
        >
          <span aria-hidden="true" className="inline-block h-5 w-5 rounded-full bg-white shadow-sm" />
        </span>
      </button>
    </div>
  );

  return (
    <ClientLayout title="Settings" user={auth?.user}>
      <Head title="Settings" />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader title="Settings" subtitle="Manage your preferences" icon="Settings" />

        <div className="client-page-content mx-auto max-w-4xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {/* Error Display */}
          {errors.general && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{errors.general}</p>
            </div>
          )}

          {/* Notification Settings */}
          <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <IconMapper name="Bell" size={20} className="text-red-600 dark:text-red-400" />
              Notification Preferences
            </h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Email Notifications"
                description="Receive updates via email"
                field="email_notifications"
                icon="Mail"
              />
              <ToggleSwitch
                label="SMS Notifications"
                description="Receive alerts via SMS"
                field="sms_notifications"
                icon="Smartphone"
              />
              <ToggleSwitch
                label="Push Notifications"
                description="Browser push notifications"
                field="push_notifications"
                icon="Bell"
              />
            </div>
          </Card>

          {/* Alert Settings */}
          <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <IconMapper name="AlertCircle" size={20} className="text-red-600 dark:text-red-400" />
              Alert Settings
            </h3>
            <div className="space-y-3">
              <ToggleSwitch
                label="Incident Alerts"
                description="Get notified about security incidents"
                field="incident_alerts"
                icon="ShieldAlert"
              />
              <ToggleSwitch
                label="Invoice Reminders"
                description="Payment due date reminders"
                field="invoice_reminders"
                icon="CreditCard"
              />
              <ToggleSwitch
                label="Report Notifications"
                description="New report availability alerts"
                field="report_notifications"
                icon="FileText"
              />
            </div>
          </Card>

          {/* Regional Settings */}
          <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
              <IconMapper name="Globe" size={20} className="text-red-600 dark:text-red-400" />
              Regional Settings
            </h3>
            <div className="space-y-4">
              {/* Language */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg shrink-0">
                      <IconMapper name="Languages" size={18} className="text-red-600 dark:text-red-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Language</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Display language</p>
                    </div>
                  </div>
                  <select
                    value={form.language}
                    onChange={(e) => handleSelectChange('language', e.target.value)}
                    disabled={loading.language}
                    className="w-40 max-w-[48%] rounded-xl border border-gray-300 bg-white px-3 py-2 text-right text-sm text-gray-900 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                  >
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              {/* Timezone */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg shrink-0">
                      <IconMapper name="Clock" size={18} className="text-red-600 dark:text-red-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Timezone</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Local time zone</p>
                    </div>
                  </div>
                  <select
                    value={form.timezone}
                    onChange={(e) => handleSelectChange('timezone', e.target.value)}
                    disabled={loading.timezone}
                    className="w-40 max-w-[48%] rounded-xl border border-gray-300 bg-white px-3 py-2 text-right text-sm text-gray-900 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                  >
                    <option value="Africa/Blantyre">Africa/Blantyre (CAT)</option>
                    <option value="Africa/Lusaka">Africa/Lusaka (CAT)</option>
                    <option value="Africa/Harare">Africa/Harare (CAT)</option>
                    <option value="Africa/Johannesburg">Africa/Johannesburg (SAST)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              {/* Date Format */}
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg shrink-0">
                      <IconMapper name="Calendar" size={18} className="text-red-600 dark:text-red-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Date Format</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Preferred date display</p>
                    </div>
                  </div>
                  <select
                    value={form.date_format}
                    onChange={(e) => handleSelectChange('date_format', e.target.value)}
                    disabled={loading.date_format}
                    className="w-40 max-w-[48%] rounded-xl border border-gray-300 bg-white px-3 py-2 text-right text-sm text-gray-900 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
                  >
                    <option value="d/m/Y">DD/MM/YYYY</option>
                    <option value="m/d/Y">MM/DD/YYYY</option>
                    <option value="Y-m-d">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>
            </div>
          </Card>

          {/* Client Info */}
          {client && (
            <Card className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                <IconMapper name="Building" size={20} className="text-red-600 dark:text-red-400" />
                Client Account
              </h3>
              <div className="p-3 sm:p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <p className="text-xs text-gray-500 dark:text-gray-400">Linked Client</p>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{client.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Contact your security provider for account-level changes.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
