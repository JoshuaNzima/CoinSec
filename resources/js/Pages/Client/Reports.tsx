import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import { formatDistanceToNow } from '@/Components/format';
import { StatusBadge, SeverityBadge } from '@/Pages/Client/Partials/ClientStatusBadges';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface Incident {
  id: number;
  title: string;
  description: string | null;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  site_name: string | null;
  guard_name: string | null;
  created_at: string;
  resolved_at: string | null;
}

interface ClientReportsProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
  } | null;
  incidents: Incident[];
  submittedReports: {
    id: number;
    ticket_number: string;
    subject: string;
    status: string;
    created_at: string;
    message: string | null;
  }[];
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ClientReports({ auth, client, incidents, submittedReports }: ClientReportsProps) {
  const [filter, setFilter] = useState<{ status: string; severity: string }>({ status: 'all', severity: 'all' });
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'send' | 'from-coin'>('send');
  const reportForm = useForm({
    subject: '',
    message: '',
    category: 'security',
    priority: 'medium',
  });

  const handleSubmitReport = (event: React.FormEvent) => {
    event.preventDefault();
    reportForm.post(safeRoute('client.support.store'), {
      onSuccess: () => reportForm.reset(),
    });
  };

  const handleViewIncident = (incident: Incident) => {
    setSelectedIncident(incident);
    setIsDetailModalOpen(true);
  };

  const filteredIncidents = incidents.filter((incident) => {
    if (filter.status !== 'all' && incident.status !== filter.status) return false;
    if (filter.severity !== 'all' && incident.severity !== filter.severity) return false;
    return true;
  });

  const stats = {
    total: incidents.length,
    open: incidents.filter((i) => i.status === 'open').length,
    resolved: incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length,
    critical: incidents.filter((i) => i.severity === 'critical').length,
  };

  if (!client) {
    return (
      <ClientLayout title="Reports" user={auth?.user}>
        <Head title="Reports" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  Your account is not linked to any client. Please contact support for assistance.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Reports" user={auth?.user}>
      <Head title="Reports" />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="Security Reports"
          subtitle="View incidents and reports for your sites"
          icon="FileText"
        />

        <div className="client-page-content mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          <section className="space-y-4 sm:hidden" aria-label="Client reports">
            <div className="grid grid-cols-2 rounded-2xl border border-gray-200/80 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-gray-900">
              <button
                type="button"
                onClick={() => setMobileTab('send')}
                aria-pressed={mobileTab === 'send'}
                className={`min-h-11 rounded-xl px-2 text-xs font-semibold transition-colors ${
                  mobileTab === 'send'
                    ? 'bg-red-900 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                Send to Coin
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('from-coin')}
                aria-pressed={mobileTab === 'from-coin'}
                className={`min-h-11 rounded-xl px-2 text-xs font-semibold transition-colors ${
                  mobileTab === 'from-coin'
                    ? 'bg-red-900 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                Reports from Coin
              </button>
            </div>

            {mobileTab === 'send' ? (
              <>
                <Card className="space-y-4 p-4 dark:border-gray-700 dark:bg-gray-800">
                  <div>
                    <h2 className="text-base font-bold text-red-950 dark:text-white">Send a report to Coin</h2>
                    <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                      Submit a security report for the Coin team to review. It will be tracked as a support ticket.
                    </p>
                  </div>
                  <form onSubmit={handleSubmitReport} className="space-y-4">
                    <div>
                      <label
                        htmlFor="report-subject"
                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Report title
                      </label>
                      <input
                        id="report-subject"
                        required
                        maxLength={255}
                        value={reportForm.data.subject}
                        onChange={(event) => reportForm.setData('subject', event.target.value)}
                        placeholder="Briefly describe the issue"
                        className="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {reportForm.errors.subject && (
                        <p className="mt-1 text-xs text-red-600">{reportForm.errors.subject}</p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="report-priority"
                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Priority
                      </label>
                      <select
                        id="report-priority"
                        value={reportForm.data.priority}
                        onChange={(event) => reportForm.setData('priority', event.target.value)}
                        className="min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="report-message"
                        className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Details
                      </label>
                      <textarea
                        id="report-message"
                        required
                        rows={5}
                        value={reportForm.data.message}
                        onChange={(event) => reportForm.setData('message', event.target.value)}
                        placeholder="Include what happened, where, and when"
                        className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {reportForm.errors.message && (
                        <p className="mt-1 text-xs text-red-600">{reportForm.errors.message}</p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      disabled={reportForm.processing}
                      className="min-h-11 w-full bg-red-900 text-white hover:bg-red-800"
                    >
                      <IconMapper name="Send" size={16} className="mr-2" />
                      {reportForm.processing ? 'Sending report…' : 'Send report'}
                    </Button>
                  </form>
                </Card>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-red-950 dark:text-white">Your reports</h2>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {submittedReports.length} submitted
                    </span>
                  </div>
                  {submittedReports.length === 0 ? (
                    <Card className="p-5 text-center dark:border-gray-700 dark:bg-gray-800">
                      <p className="text-sm text-gray-500 dark:text-gray-400">Reports you send will appear here.</p>
                    </Card>
                  ) : (
                    submittedReports.map((report) => (
                      <Link key={report.id} href={safeRoute('client.support.show', report.id)} className="block">
                        <Card className="space-y-2 p-4 dark:border-gray-700 dark:bg-gray-800">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{report.subject}</h3>
                            <StatusBadge status={report.status} />
                          </div>
                          <p className="line-clamp-2 text-xs text-gray-600 dark:text-gray-400">{report.message}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            {report.ticket_number} · {formatDate(report.created_at)}
                          </p>
                        </Card>
                      </Link>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gray-500 dark:text-gray-400">Incidents recorded by Coin for your sites.</p>
                {incidents.length === 0 ? (
                  <Card className="p-6 text-center dark:border-gray-700 dark:bg-gray-800">
                    <IconMapper name="FileText" size={36} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-sm text-gray-500 dark:text-gray-400">No reports from Coin yet.</p>
                  </Card>
                ) : (
                  incidents.map((incident) => (
                    <Card
                      key={incident.id}
                      className="space-y-3 p-4 dark:border-gray-700 dark:bg-gray-800"
                      onClick={() => handleViewIncident(incident)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handleViewIncident(incident);
                        }
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{incident.title}</h3>
                        <IconMapper name="ChevronRight" size={18} className="shrink-0 text-gray-400" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <SeverityBadge severity={incident.severity} />
                        <StatusBadge status={incident.status} />
                      </div>
                      {incident.description && (
                        <p className="line-clamp-2 text-xs text-gray-600 dark:text-gray-400">{incident.description}</p>
                      )}
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        {incident.site_name ?? 'Site'} · {formatDate(incident.created_at)}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            )}
          </section>

          <section className="hidden space-y-6 sm:block" aria-label="Client reports">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-100 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMobileTab('send')}
                  aria-pressed={mobileTab === 'send'}
                  className={`flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition ${
                    mobileTab === 'send'
                      ? 'bg-red-950 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <IconMapper name="Send" size={17} />
                  Send to Coin
                  {submittedReports.length > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        mobileTab === 'send'
                          ? 'bg-white/15 text-white'
                          : 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200'
                      }`}
                    >
                      {submittedReports.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('from-coin')}
                  aria-pressed={mobileTab === 'from-coin'}
                  className={`flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold transition ${
                    mobileTab === 'from-coin'
                      ? 'bg-red-950 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <IconMapper name="FileText" size={17} />
                  Reports from Coin
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      mobileTab === 'from-coin'
                        ? 'bg-white/15 text-white'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {incidents.length}
                  </span>
                </button>
              </div>
              <p className="mr-2 text-sm text-gray-500 dark:text-gray-400">
                {mobileTab === 'send'
                  ? 'Contact the Coin team about a security concern.'
                  : 'Incidents recorded for your sites.'}
              </p>
            </div>

            {mobileTab === 'send' ? (
              <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.9fr)]">
                <Card className="overflow-hidden border-gray-200 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <div className="border-b border-gray-100 bg-gradient-to-r from-red-950 to-red-900 px-6 py-5 text-white dark:border-gray-700">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                        <IconMapper name="MessageSquareText" size={21} />
                      </span>
                      <div>
                        <h2 className="text-lg font-bold">Send a report to Coin</h2>
                        <p className="mt-0.5 text-sm text-red-100">Share the details and our team will follow up.</p>
                      </div>
                    </div>
                  </div>
                  <form onSubmit={handleSubmitReport} className="space-y-5 p-6">
                    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_220px]">
                      <div>
                        <label
                          htmlFor="report-subject-desktop"
                          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                        >
                          Report title
                        </label>
                        <input
                          id="report-subject-desktop"
                          required
                          maxLength={255}
                          value={reportForm.data.subject}
                          onChange={(event) => reportForm.setData('subject', event.target.value)}
                          placeholder="Briefly describe the issue"
                          className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-800/15 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                        {reportForm.errors.subject && (
                          <p className="mt-1 text-xs text-red-600">{reportForm.errors.subject}</p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor="report-priority-desktop"
                          className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                        >
                          Priority
                        </label>
                        <select
                          id="report-priority-desktop"
                          value={reportForm.data.priority}
                          onChange={(event) => reportForm.setData('priority', event.target.value)}
                          className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:border-red-800 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="report-message-desktop"
                        className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        Details
                      </label>
                      <textarea
                        id="report-message-desktop"
                        required
                        rows={7}
                        value={reportForm.data.message}
                        onChange={(event) => reportForm.setData('message', event.target.value)}
                        placeholder="Include what happened, where, and when"
                        className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 focus:border-red-800 focus:outline-none focus:ring-2 focus:ring-red-800/15 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {reportForm.errors.message && (
                        <p className="mt-1 text-xs text-red-600">{reportForm.errors.message}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-700">
                      <p className="max-w-lg text-xs leading-5 text-gray-500 dark:text-gray-400">
                        This will be tracked as a security support ticket. You can follow updates from your report list.
                      </p>
                      <Button
                        type="submit"
                        disabled={reportForm.processing}
                        className="min-h-11 min-w-40 bg-red-900 px-5 text-white hover:bg-red-800"
                      >
                        <IconMapper name="Send" size={16} className="mr-2" />
                        {reportForm.processing ? 'Sending report…' : 'Send report'}
                      </Button>
                    </div>
                  </form>
                </Card>

                <div className="space-y-5">
                  <Card className="border-amber-200 bg-amber-50/80 p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
                    <div className="flex gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        <IconMapper name="Info" size={19} />
                      </span>
                      <div>
                        <h3 className="font-semibold text-amber-950 dark:text-amber-200">What happens next?</h3>
                        <p className="mt-1 text-sm leading-6 text-amber-900/80 dark:text-amber-100/70">
                          Your report is sent to Coin as a support ticket. The team can review it, update its status,
                          and reply in the ticket thread.
                        </p>
                      </div>
                    </div>
                  </Card>

                  <Card className="overflow-hidden shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-700">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Your recent reports</h3>
                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Reports submitted to Coin</p>
                      </div>
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-900 dark:bg-red-900/30 dark:text-red-200">
                        {submittedReports.length}
                      </span>
                    </div>
                    {submittedReports.length === 0 ? (
                      <div className="px-5 py-10 text-center">
                        <IconMapper
                          name="FileText"
                          size={30}
                          className="mx-auto mb-2 text-gray-300 dark:text-gray-600"
                        />
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Your submitted reports will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 dark:divide-gray-700">
                        {submittedReports.slice(0, 5).map((report) => (
                          <Link
                            key={report.id}
                            href={safeRoute('client.support.show', report.id)}
                            className="block px-5 py-4 transition hover:bg-gray-50 dark:hover:bg-gray-700/40"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                  {report.subject}
                                </p>
                                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                  {report.ticket_number} · {formatDate(report.created_at)}
                                </p>
                              </div>
                              <StatusBadge status={report.status} />
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {[
                    {
                      label: 'Total reports',
                      value: stats.total,
                      icon: 'FileText',
                      color: 'text-red-800 bg-red-50 dark:text-red-200 dark:bg-red-900/30',
                    },
                    {
                      label: 'Open',
                      value: stats.open,
                      icon: 'AlertCircle',
                      color: 'text-amber-800 bg-amber-50 dark:text-amber-200 dark:bg-amber-900/30',
                    },
                    {
                      label: 'Resolved',
                      value: stats.resolved,
                      icon: 'CheckCircle',
                      color: 'text-emerald-800 bg-emerald-50 dark:text-emerald-200 dark:bg-emerald-900/30',
                    },
                    {
                      label: 'Critical',
                      value: stats.critical,
                      icon: 'AlertTriangle',
                      color: 'text-orange-800 bg-orange-50 dark:text-orange-200 dark:bg-orange-900/30',
                    },
                  ].map((stat) => (
                    <Card
                      key={stat.label}
                      className="flex items-center gap-4 p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800"
                    >
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}>
                        <IconMapper name={stat.icon} size={20} />
                      </span>
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
                        <p className="mt-0.5 text-2xl font-bold text-gray-950 dark:text-white">{stat.value}</p>
                      </div>
                    </Card>
                  ))}
                </div>

                <Card className="overflow-hidden shadow-sm dark:border-gray-700 dark:bg-gray-800">
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gray-100 px-5 py-4 dark:border-gray-700">
                    <div>
                      <h2 className="font-semibold text-gray-950 dark:text-white">Reports from Coin</h2>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Incidents recorded by Coin for your sites.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                        Status
                        <select
                          value={filter.status}
                          onChange={(event) => setFilter({ ...filter, status: event.target.value })}
                          className="mt-1 block min-h-10 min-w-36 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          {['all', 'open', 'in-progress', 'resolved', 'closed'].map((status) => (
                            <option key={status} value={status}>
                              {status === 'all'
                                ? 'All statuses'
                                : status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                        Severity
                        <select
                          value={filter.severity}
                          onChange={(event) => setFilter({ ...filter, severity: event.target.value })}
                          className="mt-1 block min-h-10 min-w-36 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          {['all', 'critical', 'high', 'medium', 'low'].map((severity) => (
                            <option key={severity} value={severity}>
                              {severity === 'all'
                                ? 'All severities'
                                : severity.charAt(0).toUpperCase() + severity.slice(1)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  {filteredIncidents.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                      <IconMapper name="FileText" size={42} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                      <p className="font-medium text-gray-700 dark:text-gray-200">No reports found</p>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Try changing the selected filters or check back later.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-700">
                      {filteredIncidents.map((incident) => (
                        <button
                          key={incident.id}
                          type="button"
                          onClick={() => handleViewIncident(incident)}
                          className="group flex w-full items-center gap-5 px-5 py-4 text-left transition hover:bg-gray-50 dark:hover:bg-gray-700/40"
                        >
                          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-200 md:flex">
                            <IconMapper name="ShieldAlert" size={20} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-gray-900 dark:text-white">{incident.title}</span>
                              <SeverityBadge severity={incident.severity} />
                              <StatusBadge status={incident.status} />
                            </span>
                            {incident.description && (
                              <span className="mt-1 block line-clamp-1 text-sm text-gray-600 dark:text-gray-400">
                                {incident.description}
                              </span>
                            )}
                            <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                              {incident.site_name && (
                                <span className="inline-flex items-center gap-1.5">
                                  <IconMapper name="Building" size={13} />
                                  {incident.site_name}
                                </span>
                              )}
                              {incident.guard_name && (
                                <span className="inline-flex items-center gap-1.5">
                                  <IconMapper name="Shield" size={13} />
                                  {incident.guard_name}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1.5">
                                <IconMapper name="Clock" size={13} />
                                {formatDistanceToNow(incident.created_at)}
                              </span>
                            </span>
                          </span>
                          <span className="hidden shrink-0 text-right sm:block">
                            <span className="block text-xs text-gray-500 dark:text-gray-400">
                              {formatDate(incident.created_at)}
                            </span>
                            <IconMapper
                              name="ChevronRight"
                              size={17}
                              className="ml-auto mt-2 text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-red-800"
                            />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Incident Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent size="lg">
          {selectedIncident && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <IconMapper name="AlertTriangle" size={20} className="text-red-600 dark:text-red-400" />
                  Incident Details
                </DialogTitle>
              </DialogHeader>

              <DialogBody className="space-y-4">
                {/* Status & Severity */}
                <div className="flex gap-2">
                  <StatusBadge status={selectedIncident.status} />
                  <SeverityBadge severity={selectedIncident.severity} />
                </div>

                {/* Title */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Title</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{selectedIncident.title}</p>
                </div>

                {/* Description */}
                {selectedIncident.description && (
                  <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Description</p>
                    <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                      {selectedIncident.description}
                    </p>
                  </div>
                )}

                {/* Type */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Incident Type</p>
                  <p className="text-sm text-gray-900 dark:text-gray-100 capitalize">
                    {selectedIncident.type.replace('_', ' ')}
                  </p>
                </div>

                {/* Location & Personnel */}
                <div className="grid grid-cols-2 gap-3">
                  {selectedIncident.site_name && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Site</p>
                      <p className="text-sm text-gray-900 dark:text-gray-100">{selectedIncident.site_name}</p>
                    </div>
                  )}
                  {selectedIncident.guard_name && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Reported By</p>
                      <p className="text-sm text-gray-900 dark:text-gray-100">{selectedIncident.guard_name}</p>
                    </div>
                  )}
                </div>

                {/* Timestamps */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Reported</p>
                      <p className="text-gray-900 dark:text-gray-100">{formatDate(selectedIncident.created_at)}</p>
                    </div>
                    {selectedIncident.resolved_at && (
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Resolved</p>
                        <p className="text-gray-900 dark:text-gray-100">{formatDate(selectedIncident.resolved_at)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Close Button */}
                <Button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  Close
                </Button>
              </DialogBody>
            </>
          )}
        </DialogContent>
      </Dialog>
    </ClientLayout>
  );
}
