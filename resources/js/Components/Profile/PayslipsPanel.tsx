import React from 'react';
import { AlertCircle, Download, FileText, RefreshCw } from 'lucide-react';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/Components/ui/card';
import EmptyState from '@/Components/ui/empty-state';
import { safeRoute } from '@/utils/route';

interface Payslip {
  id: number;
  period_start: string;
  period_end: string;
  payroll_group: string | null;
  gross: number;
  net: number;
  payment_status: string;
  paid_at: string | null;
  download_url: string;
}

function isPayslip(value: unknown): value is Payslip {
  if (!value || typeof value !== 'object') return false;
  const payslip = value as Partial<Payslip>;

  return (
    typeof payslip.id === 'number' &&
    typeof payslip.period_start === 'string' &&
    typeof payslip.period_end === 'string' &&
    (typeof payslip.payroll_group === 'string' || payslip.payroll_group === null) &&
    typeof payslip.gross === 'number' &&
    typeof payslip.net === 'number' &&
    typeof payslip.payment_status === 'string' &&
    (typeof payslip.paid_at === 'string' || payslip.paid_at === null) &&
    typeof payslip.download_url === 'string'
  );
}

function formatCurrency(value: number): string {
  return `MWK ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPeriod(start: string, end: string): string {
  const formatDate = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  return `${formatDate(start)} – ${formatDate(end)}`;
}

export default function PayslipsPanel() {
  const [payslips, setPayslips] = React.useState<Payslip[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadPayslips = React.useCallback(async (signal?: AbortSignal) => {
    const url = safeRoute('profile.payslips');
    if (url === '#') {
      setError('Payslips are temporarily unavailable. Please try again later.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!response.ok) throw new Error('Unable to load your payslips right now.');

      const payload: unknown = await response.json();
      if (!payload || typeof payload !== 'object' || !('payslips' in payload) || !Array.isArray(payload.payslips)) {
        throw new Error('The payslip response was invalid. Please try again later.');
      }
      if (!payload.payslips.every(isPayslip)) {
        throw new Error('The payslip response was invalid. Please try again later.');
      }

      setPayslips(payload.payslips);
    } catch (loadError) {
      if (loadError instanceof DOMException && loadError.name === 'AbortError') return;
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your payslips right now.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    void loadPayslips(controller.signal);
    return () => controller.abort();
  }, [loadPayslips]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-coin-500" />
            Payslips
          </CardTitle>
          <CardDescription className="mt-1">Download PDF statements for your approved payroll runs.</CardDescription>
        </div>
        <Button type="button" variant="outline" onClick={() => void loadPayslips()} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => void loadPayslips()} disabled={loading}>
              Try again
            </Button>
          </div>
        ) : loading ? (
          <p role="status" className="text-sm text-gray-600 dark:text-gray-400">
            Loading your payslips…
          </p>
        ) : payslips.length === 0 ? (
          <EmptyState
            title="No payslips available"
            description="Payslips appear here after your payroll has been approved and processed."
            icon={<FileText className="h-6 w-6" />}
            size="sm"
          />
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {payslips.map((payslip) => (
              <div
                key={payslip.id}
                className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                      {formatPeriod(payslip.period_start, payslip.period_end)}
                    </h3>
                    <Badge variant={payslip.payment_status === 'paid' ? 'success' : 'secondary'}>
                      {payslip.payment_status === 'paid' ? 'Paid' : 'Approved'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    {payslip.payroll_group ? `${payslip.payroll_group} · ` : ''}
                    Gross {formatCurrency(payslip.gross)}
                    {payslip.paid_at ? ` · Paid ${new Date(`${payslip.paid_at}T00:00:00`).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <p className="text-xs text-gray-500 dark:text-gray-400">Net pay</p>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{formatCurrency(payslip.net)}</p>
                  </div>
                  <a
                    href={payslip.download_url}
                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-coin-700 px-3 text-sm font-medium text-white transition-colors hover:bg-coin-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coin-600 focus-visible:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus-visible:ring-coin-400"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
