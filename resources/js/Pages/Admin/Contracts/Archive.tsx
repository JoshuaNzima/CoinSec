import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


interface ContractArchiveItem {
  id: number;
  title: string | null;
  status: string;
  decision: string | null;
  signed_via: string | null;
  signed_by_name: string | null;
  signed_at: string | null;
  hard_copy_confirmed_at: string | null;
  expires_at: string | null;
  has_signed_pdf: boolean;
  has_contract_file: boolean;
  client_name: string;
  client_id: number;
}

interface Paginator {
  data: ContractArchiveItem[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

interface ArchiveProps {
  contracts: Paginator;
  filters: {
    search: string;
    status: string;
  };
}

const STATUS_STYLES: Record<string, string> = {
  signed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  hard_copy: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  reminded: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  sent: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  draft: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  expired: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

const STATUS_LABELS: Record<string, string> = {
  signed: 'Signed',
  hard_copy: 'Hard Copy',
  reminded: 'Awaiting Signature',
  sent: 'Pending Signature',
  draft: 'Draft',
  expired: 'Expired',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ContractArchive({ contracts, filters }: ArchiveProps) {
  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || '');

  const applyFilters = (nextStatus: string, nextSearch: string) => {
    router.get(
      route('admin.contracts.archive'),
      {
        status: nextStatus || undefined,
        search: nextSearch || undefined,
      },
      { preserveState: true },
    );
  };

  const summary = useMemo(() => {
    return {
      total: contracts.total,
      digital: contracts.data.filter((c) => c.signed_via === 'digital').length,
      hardCopy: contracts.data.filter((c) => c.signed_via === 'hard_copy').length,
      awaiting: contracts.data.filter((c) => ['sent', 'reminded', 'draft'].includes(c.status) && !c.decision).length,
    };
  }, [contracts]);

  const statusChips = [
    { key: '', label: 'All' },
    { key: 'signed', label: 'Signed' },
    { key: 'hard_copy', label: 'Hard Copy' },
    { key: 'sent', label: 'Pending' },
    { key: 'reminded', label: 'Reminded' },
  ];

  const hasRecords = contracts.data.length > 0;

  const renderSummaryTile = (icon: string, label: string, value: number, color: string) => (
    <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2 mb-1">
        <IconMapper name={icon} size={16} className={color} />
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{label}</p>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
    </div>
  );

  return (
    <AuthenticatedLayout header="Contract Archive">
      <Head title="Contract Archive" />
      <PageContainer>
        <PageHeader title={"Contract Archive"} />

      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-br from-red-900 via-red-800 to-red-900 text-white rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                <IconMapper name="Archive" size={26} />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Contract Archive</h1>
                <p className="text-red-100 text-sm mt-0.5">Digitally signed & hard-copy confirmed client contracts</p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {renderSummaryTile('FileStack', 'Total Records', summary.total, 'text-red-600 dark:text-red-400')}
          {renderSummaryTile('PenTool', 'Digitally Signed', summary.digital, 'text-emerald-600 dark:text-emerald-400')}
          {renderSummaryTile('FileText', 'Hard Copy', summary.hardCopy, 'text-blue-600 dark:text-blue-400')}
          {renderSummaryTile('Clock', 'Awaiting Decision', summary.awaiting, 'text-amber-600 dark:text-amber-400')}
        </div>

        {/* Filters */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <IconMapper name="Search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyFilters(status, search)}
                placeholder="Search by client name or contract title..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <Button onClick={() => applyFilters(status, search)} className="bg-red-600 hover:bg-red-700">
              <IconMapper name="Search" size={16} className="mr-2" />
              Search
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            {statusChips.map((chip) => (
              <button
                key={chip.key}
                onClick={() => {
                  setStatus(chip.key);
                  applyFilters(chip.key, search);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  status === chip.key
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </Card>

        {/* Table */}
        <Card className="overflow-hidden">
          {!hasRecords ? (
            <div className="p-12 text-center">
              <IconMapper name="FileX" size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No contracts found</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {filters.search || filters.status
                  ? 'Try adjusting your search or filter.'
                  : 'Signed contracts will appear here once clients complete the review flow.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Client
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Contract
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Status
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Via
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Signed By
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Signed On
                    </th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.data.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center font-bold text-sm text-purple-700 dark:text-purple-300 shrink-0">
                            {(c.client_name || '?').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-[180px]">
                              {c.client_name}
                            </p>
                            <p className="text-xs text-gray-400">ID #{c.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300 max-w-[220px] truncate">
                        {c.title || 'Service Agreement'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[c.status] || 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'}`}
                        >
                          <IconMapper
                            name={c.status === 'signed' || c.status === 'hard_copy' ? 'CheckCircle' : 'Clock'}
                            size={12}
                          />
                          {STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {c.signed_via ? (
                          <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300">
                            <IconMapper name={c.signed_via === 'digital' ? 'PenTool' : 'FileText'} size={13} />
                            {c.signed_via === 'digital' ? 'Digital' : 'Hard copy'}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-700 dark:text-gray-300">{c.signed_by_name || '—'}</td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                        {c.signed_via === 'hard_copy' ? formatDate(c.hard_copy_confirmed_at) : formatDate(c.signed_at)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {c.has_signed_pdf && (
                            <a
                              href={route('admin.contracts.download', c.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg transition-colors"
                              title="Download signed PDF"
                            >
                              <IconMapper name="Download" size={13} />
                              Signed PDF
                            </a>
                          )}
                          {c.has_contract_file && !c.has_signed_pdf && (
                            <a
                              href={route('admin.contracts.view', c.id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-medium rounded-lg transition-colors"
                              title="View original contract"
                            >
                              <IconMapper name="Eye" size={13} />
                              View
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Pagination */}
        {contracts.last_page > 1 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Showing {contracts.from ?? 0} to {contracts.to ?? 0} of {contracts.total} contracts
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={contracts.current_page <= 1}
                onClick={() =>
                  router.get(
                    route('admin.contracts.archive'),
                    { ...filters, page: contracts.current_page - 1 },
                    { preserveState: true },
                  )
                }
              >
                ← Prev
              </Button>
              {Array.from({ length: contracts.last_page }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === contracts.last_page || Math.abs(p - contracts.current_page) <= 1)
                .reduce<(number | string)[]>((acc, p, i, arr) => {
                  if (i > 0 && typeof arr[i - 1] === 'number' && p - Number(arr[i - 1]) > 1) acc.push('…');
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  typeof p === 'string' ? (
                    <span key={`e-${i}`} className="px-1 text-gray-400 text-sm">
                      …
                    </span>
                  ) : (
                    <Button
                      key={p}
                      variant={p === contracts.current_page ? 'default' : 'outline'}
                      size="sm"
                      onClick={() =>
                        router.get(route('admin.contracts.archive'), { ...filters, page: p }, { preserveState: true })
                      }
                      className={p === contracts.current_page ? 'bg-red-600 hover:bg-red-700' : ''}
                    >
                      {p}
                    </Button>
                  ),
                )}
              <Button
                variant="outline"
                size="sm"
                disabled={contracts.current_page >= contracts.last_page}
                onClick={() =>
                  router.get(
                    route('admin.contracts.archive'),
                    { ...filters, page: contracts.current_page + 1 },
                    { preserveState: true },
                  )
                }
              >
                Next →
              </Button>
            </div>
          </div>
        )}

        <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
          Digitally signed PDFs include the captured signature, signer name, timestamp and IP address.
        </p>
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
