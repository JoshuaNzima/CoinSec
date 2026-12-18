import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import { safeRoute } from '@/utils/route';
import type { User } from '@/types';

type AuditEntry = {
  id: string;
  source: string;
  who: string;
  action: string;
  subject: string | null;
  description: string | null;
  at: string | null;
  ip_address: string | null;
  details: {
    method?: string;
    route?: string | null;
    path?: string;
    status?: number;
    field?: string;
  } | null;
};

type Props = {
  auth?: {
    user?: User;
  };
  entries: AuditEntry[];
};

function isAuditEntry(value: unknown): value is AuditEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const entry = value as Partial<AuditEntry>;

  return (
    typeof entry.id === 'string' &&
    typeof entry.source === 'string' &&
    typeof entry.who === 'string' &&
    typeof entry.action === 'string' &&
    (entry.details === null ||
      (typeof entry.details === 'object' &&
        (entry.details.status === undefined || typeof entry.details.status === 'number') &&
        (entry.details.route === undefined ||
          entry.details.route === null ||
          typeof entry.details.route === 'string') &&
        (entry.details.field === undefined || typeof entry.details.field === 'string')))
  );
}

const Audit: React.FC<Props> = ({ auth, entries: initialEntries }) => {
  const [entries, setEntries] = React.useState(initialEntries);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = async () => {
    setRefreshing(true);
    setError(null);

    try {
      const response = await fetch(safeRoute('superadmin.audit.data'), {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
      });

      if (!response.ok) {
        throw new Error(`Audit feed request failed (${response.status}).`);
      }

      const payload: unknown = await response.json();
      if (
        !payload ||
        typeof payload !== 'object' ||
        !('entries' in payload) ||
        !Array.isArray(payload.entries) ||
        !payload.entries.every(isAuditEntry)
      ) {
        throw new Error('The audit feed returned an invalid response.');
      }

      setEntries(payload.entries);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to refresh the audit feed.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <AuthenticatedLayout header="Audit Trail" user={auth?.user}>
      <Head title="Audit Trail" />
      <PageContainer>
        <div className="mx-auto max-w-6xl space-y-6 p-6">
          <SuperAdminPageHeader
            title="Audit Trail"
            description="Review user actions and changes across the system."
            iconName="Search"
            eyebrow="TECHNICAL OVERSIGHT"
          />

          <section className="rounded-xl border border-gray-200 bg-white p-5 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Recent Activity</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing the latest {entries.length} events from system, activity, and Finance audit trails.
                </p>
              </div>
              <button
                type="button"
                onClick={refresh}
                disabled={refreshing}
                className="rounded-md bg-coin-700 px-3 py-2 text-sm font-medium text-white hover:bg-coin-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-coin-600 dark:hover:bg-coin-500"
              >
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
              >
                {error}
              </div>
            )}

            {entries.length === 0 ? (
              <p className="text-sm text-gray-600 dark:text-gray-400">No audit entries are available.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-400">
                      <th className="px-3 py-2 font-medium">When</th>
                      <th className="px-3 py-2 font-medium">Actor</th>
                      <th className="px-3 py-2 font-medium">Action</th>
                      <th className="px-3 py-2 font-medium">Source / record</th>
                      <th className="px-3 py-2 font-medium">Result</th>
                      <th className="px-3 py-2 font-medium">IP address</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="border-b border-gray-200 last:border-0 dark:border-gray-700">
                        <td className="whitespace-nowrap px-3 py-3">
                          {entry.at ? new Date(entry.at).toLocaleString() : '-'}
                        </td>
                        <td className="px-3 py-3">{entry.who}</td>
                        <td className="px-3 py-3">
                          <span className="font-medium">{entry.action}</span>
                          {entry.description && (
                            <span
                              className="mt-1 block max-w-xs truncate text-xs text-gray-600 dark:text-gray-400"
                              title={entry.description}
                            >
                              {entry.description}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <span>{entry.source}</span>
                          {entry.subject && (
                            <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">{entry.subject}</span>
                          )}
                          {entry.details?.route && (
                            <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">
                              {entry.details.route}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">{entry.details?.status ?? entry.details?.field ?? '-'}</td>
                        <td className="px-3 py-3 font-mono text-xs">{entry.ip_address ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
};

export default Audit;
