import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { safeRoute } from '@/utils/route';

interface Props {
  attendance: {
    requireSiteScan: boolean;
  };
  notifications: {
    email: boolean;
    downs: boolean;
    incentives: boolean;
  };
  isSergeant: boolean;
}

/**
 * Supervisor / sergeant settings (Supervisor Improvement Plan, Phase 5.3).
 *
 * Brought onto the shared shell and the `Components/ui/` kit: the bespoke
 * gradient hero and the page-level background wrapper are gone, `PageHeader`
 * is the header and the cards are the shared primitives. The body is
 * `PageContainer`, so the shell owns the gutters and the vertical rhythm and
 * the page only narrows the reading column.
 */
export default function Settings({ attendance, notifications, isSergeant }: Props) {
  const [prefs, setPrefs] = useState({
    email: notifications?.email ?? true,
    downs: notifications?.downs ?? true,
    incentives: notifications?.incentives ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const roleLabel = isSergeant ? 'Sergeant' : 'Supervisor';

  const handleToggle = (key: keyof typeof prefs, checked: boolean) => {
    setPrefs((prev) => ({ ...prev, [key]: checked }));
    setSaved(false);
  };

  const handleSave = () => {
    setSaving(true);
    router.post(
      safeRoute('supervisor.settings.update'),
      {
        notifications: prefs,
      },
      {
        preserveScroll: true,
        onSuccess: () => {
          setSaved(true);
        },
        onFinish: () => setSaving(false),
      },
    );
  };

  return (
    <AuthenticatedLayout header={`${roleLabel} Settings`}>
      <Head title="Settings" />

      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader title={`${roleLabel} Settings`} description="Manage your preferences and configuration." />

        {saved ? (
          <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-200">
            <IconMapper name="CheckCircle" size={18} />
            Settings saved successfully.
          </div>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="Bell" size={20} className="text-coin-500" />
              Notification Preferences
            </CardTitle>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Choose which notifications you want to receive as a {roleLabel.toLowerCase()}.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-3">
              <Checkbox
                id="notification-email"
                checked={prefs.email}
                onCheckedChange={(checked) => handleToggle('email', checked as boolean)}
              />
              <Label htmlFor="notification-email" className="text-gray-700 dark:text-gray-300">
                Email notifications
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox
                id="notification-downs"
                checked={prefs.downs}
                onCheckedChange={(checked) => handleToggle('downs', checked as boolean)}
              />
              <Label htmlFor="notification-downs" className="text-gray-700 dark:text-gray-300">
                Down report alerts
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox
                id="notification-incentives"
                checked={prefs.incentives}
                onCheckedChange={(checked) => handleToggle('incentives', checked as boolean)}
              />
              <Label htmlFor="notification-incentives" className="text-gray-700 dark:text-gray-300">
                Incentive notifications
              </Label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="ScanLine" size={20} className="text-coin-500" />
              Attendance & Scanner
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
              <div className="flex items-center gap-3">
                <IconMapper name="QrCode" size={20} className="text-gray-500 dark:text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900 dark:text-gray-100">Require Site Scan</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Guards must scan the site QR before checking in
                  </p>
                </div>
              </div>
              <Badge variant={attendance.requireSiteScan ? 'success' : 'secondary'}>
                {attendance.requireSiteScan ? 'Required' : 'Optional'}
              </Badge>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              This setting is configured by your administrator and applies to all guards under your supervision.
            </p>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button onClick={handleSave} disabled={saving}>
            <IconMapper name="Save" size={16} className="mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
