import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

const frontDeskFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-500 dark:focus:ring-coin-500';

interface Settings {
  visitor_badge_prefix: string;
  auto_notify_security: boolean;
  working_hours: string;
  default_ticket_priority: TicketPriority;
}

interface Props {
  settings: Settings;
  options?: { priorities: TicketPriority[] };
}

export default function FrontDeskSettings({
  settings,
  options = { priorities: ['low', 'normal', 'high', 'urgent'] },
}: Props) {
  const { data, setData, processing, errors } = useForm<Settings>({
    visitor_badge_prefix: settings.visitor_badge_prefix,
    auto_notify_security: !!settings.auto_notify_security,
    working_hours: settings.working_hours,
    default_ticket_priority: settings.default_ticket_priority,
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.post(safeRoute('admin.front-desk.settings.update'), { ...data }, { preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Front Desk Settings">
      <Head title="Front Desk Settings" />
      <PageContainer className="mx-auto max-w-4xl">
        <PageHeader
          title="Front desk settings"
          description="Set the defaults used when registering visitors and service tickets."
        />

        <PushNotificationSettings />

        <form onSubmit={onSubmit} className="space-y-4 sm:space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Front desk defaults</CardTitle>
              <CardDescription>These values prefill new visitor and ticket records.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Visitor badge prefix
                    </label>
                    <input
                      className={frontDeskFieldClassName}
                      value={data.visitor_badge_prefix}
                      onChange={(e) => setData('visitor_badge_prefix', e.target.value)}
                    />
                    {errors.visitor_badge_prefix && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.visitor_badge_prefix}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Default ticket priority
                    </label>
                    <select
                      className={frontDeskFieldClassName}
                      value={data.default_ticket_priority}
                      onChange={(e) => {
                        const priority = options.priorities.find((item) => item === e.target.value);
                        if (priority) setData('default_ticket_priority', priority);
                      }}
                    >
                      {options.priorities.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    {errors.default_ticket_priority && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.default_ticket_priority}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Working hours
                    </label>
                    <input
                      placeholder="08:00-17:00"
                      className={frontDeskFieldClassName}
                      value={data.working_hours}
                      onChange={(e) => setData('working_hours', e.target.value)}
                    />
                    {errors.working_hours && (
                      <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.working_hours}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2 flex items-center gap-3">
                    <input
                      id="notify"
                      type="checkbox"
                      checked={!!data.auto_notify_security}
                      onChange={(e) => setData('auto_notify_security', e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 bg-white text-coin-600 focus:ring-2 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-coin-500 dark:focus:ring-coin-500"
                    />
                    <label htmlFor="notify" className="text-sm text-gray-700 dark:text-gray-300">
                      Auto-notify security on visitor check-in
                    </label>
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
      </PageContainer>
    </AuthenticatedLayout>
  );
}
