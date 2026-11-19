import React from 'react';
import { safeRoute } from '@/utils/route';
import { formatDateMW } from '@/Components/format';

interface AuditLogEntry {
  id: number;
  action: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  notes: string | null;
  user_name: string | null;
  created_at: string | null;
}

interface InvoiceAuditTrailProps {
  invoiceId: number;
}

const ACTION_LABELS: Record<string, string> = {
  created: 'Created',
  updated: 'Updated',
  deleted: 'Deleted',
  status_changed: 'Status changed',
  payment_recorded: 'Payment recorded',
  payment_verified: 'Payment verified',
  payment_marked_paid: 'Payment marked paid',
  payment_marked_failed: 'Payment marked failed',
};

const ACTION_STYLES: Record<string, string> = {
  created: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  updated: 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200',
  deleted: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  status_changed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  payment_recorded: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  payment_verified: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  payment_marked_paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  payment_marked_failed: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

/**
 * Renders the invoice audit trail (Phase 7.1). Logs are fetched lazily from the
 * dedicated audit-log endpoint so the invoice show page stays light.
 */
export default function InvoiceAuditTrail({ invoiceId }: InvoiceAuditTrailProps) {
  const [logs, setLogs] = React.useState<AuditLogEntry[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState(false);

  const load = React.useCallback(() => {
    setLoading(true);
    setError(null);

    fetch(safeRoute('finance.invoices.audit-log', invoiceId), {
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      credentials: 'same-origin',
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`);
        }
        return response.json();
      })
      .then((payload: { success: boolean; logs: AuditLogEntry[] }) => {
        setLogs(payload.logs ?? []);
      })
      .catch(() => {
        setError('Unable to load the audit trail.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [invoiceId]);

  const toggle = () => {
    const next = !expanded;
    setExpanded(next);

    if (next && logs === null && !loading) {
      load();
    }
  };

  return (
    <div className="border-t pt-8">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between text-left"
        aria-expanded={expanded}
      >
        <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wider">Audit Trail</h3>
        <span className="text-sm text-coin-700 dark:text-coin-200 font-medium">{expanded ? 'Hide' : 'Show'}</span>
      </button>

      {expanded && (
        <div className="mt-4 border-t border-gray-200 dark:border-gray-800 pt-4">
          {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Loading audit trail…</p>}

          {error && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              <button
                type="button"
                onClick={load}
                className="text-sm font-medium text-coin-700 hover:text-coin-800 dark:text-coin-200"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && logs !== null && logs.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">No audit entries recorded yet.</p>
          )}

          {!loading && !error && logs !== null && logs.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      When
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      User
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Action
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Change
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {log.created_at ? formatDateMW(log.created_at) : '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                        {log.user_name || 'System'}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            ACTION_STYLES[log.action] ?? 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                          }`}
                        >
                          {ACTION_LABELS[log.action] ?? log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                        {log.field ? (
                          <span>
                            <span className="font-medium">{log.field}</span>
                            {log.old_value || log.new_value ? (
                              <span className="text-gray-500 dark:text-gray-400">
                                {': '}
                                {log.old_value ?? '—'} → {log.new_value ?? '—'}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{log.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
