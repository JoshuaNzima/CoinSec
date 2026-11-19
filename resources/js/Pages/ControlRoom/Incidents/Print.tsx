import React, { useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { humaniseIncidentValue } from '@/lib/incidentTaxonomy';
import {
  formatIncidentDate,
  formatIncidentDateTime,
  incidentAssignedName,
  incidentClientName,
  incidentGuardEmployeeId,
  incidentGuardName,
  incidentReporterName,
  incidentResolvedByName,
  incidentSiteName,
} from './incidentDisplay';
import { incidentRoutes } from './incidentRoutes';
import type { IncidentCommentRow, IncidentPrintPageProps } from './incidentTypes';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Incident print sheet (master Wave 3.1, Control Room cluster)
// ===================================================================
// The A4 sheet the Print button opens. It reads its prop through a typed
// `usePage<IncidentPrintPageProps>()` and its relation names through
// `incidentDisplay` - the old body redeclared `Incident`, `IncidentComment` and
// a private `titleize` inline, resolved the back-link URL through the global helper, and
// imported `formatDate` from `@/utils/formatters` for a job the display module
// already does. The print output is unchanged; the plumbing is not.
// ===================================================================

/** One label/value pair on the sheet. */
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-gray-600 dark:text-gray-300 print:text-gray-700">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

/** One boxed section with a small caps heading. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-6 rounded-lg border border-gray-200 p-4 dark:border-gray-800 print:border-gray-300">
      <div className="mb-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 print:text-gray-600">
        {title}
      </div>
      {children}
    </section>
  );
}

export default function IncidentPrint() {
  const { incident } = usePage<IncidentPrintPageProps>().props;

  useEffect(() => {
    const timer = setTimeout(() => window.print(), 400);
    return () => clearTimeout(timer);
  }, []);

  const comments: IncidentCommentRow[] = Array.isArray(incident.comments) ? incident.comments : [];
  const guardEmployeeId = incidentGuardEmployeeId(incident);
  const guard = guardEmployeeId ? `${incidentGuardName(incident)} (${guardEmployeeId})` : incidentGuardName(incident);

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <Head title={`Print Incident #${incident.id}`} />
      <PageContainer>
        <PageHeader title={"Print"} />

      <div className="print:hidden sticky top-0 z-10 border-b border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-900/80">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <div className="font-semibold">Incident #{incident.id}</div>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="rounded-md bg-coin-700 px-3 py-1.5 text-white hover:bg-coin-600"
            >
              Print
            </button>
            <Link
              href={incidentRoutes.show(incident.id)}
              className="rounded-md bg-gray-100 px-3 py-1.5 text-gray-800 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            >
              Back
            </Link>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-4xl p-4 md:p-8 print:p-0">
        <div className="print:bg-white print:text-gray-900 dark:print:bg-white dark:print:text-gray-900">
          <header className="mb-6 flex flex-col gap-4 border-b border-gray-200 pb-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between print:border-gray-300">
            <div>
              <div className="text-xl font-bold text-coin-700 dark:text-coin-200 print:text-coin-700">
                Incident Report
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 print:text-gray-600">
                #{incident.id} &bull; {formatIncidentDate(incident.created_at)}
              </div>
            </div>

            <div className="text-sm sm:text-right">
              <div className="font-semibold">Status: {humaniseIncidentValue(incident.status) || '-'}</div>
              <div className="text-gray-600 dark:text-gray-300 print:text-gray-700">
                Severity: {humaniseIncidentValue(incident.severity) || '-'}
              </div>
              <div className="text-gray-600 dark:text-gray-300 print:text-gray-700">
                Type: {humaniseIncidentValue(incident.type) || '-'}
              </div>
            </div>
          </header>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Section title="Location">
              <div className="font-semibold">{incident.location || '-'}</div>
              <div className="mt-1 text-sm text-gray-600 dark:text-gray-300 print:text-gray-700">
                Client: {incidentClientName(incident)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300 print:text-gray-700">
                Site: {incidentSiteName(incident)}
              </div>
            </Section>

            <Section title="People">
              <div className="text-sm">
                <Field label="Reporter" value={incidentReporterName(incident)} />
                <Field label="Assigned To" value={incidentAssignedName(incident)} />
                <Field label="Guard" value={guard} />
              </div>
            </Section>
          </div>

          <Section title="Incident Details">
            <div className="space-y-4">
              <div>
                <div className="text-sm font-semibold">Title</div>
                <div className="text-sm text-gray-800 dark:text-gray-200 print:text-gray-900">
                  {incident.title || '-'}
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold">Description</div>
                <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 print:text-gray-900">
                  {incident.description || '-'}
                </div>
              </div>
            </div>
          </Section>

          {(incident.resolved_at || incident.resolved_by) && (
            <Section title="Resolution">
              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <div className="text-gray-600 dark:text-gray-300 print:text-gray-700">Resolved At</div>
                  <div className="font-semibold">{formatIncidentDateTime(incident.resolved_at)}</div>
                </div>
                <div>
                  <div className="text-gray-600 dark:text-gray-300 print:text-gray-700">Resolved By</div>
                  <div className="font-semibold">{incidentResolvedByName(incident)}</div>
                </div>
              </div>
            </Section>
          )}

          <Section title={`Comments (${comments.length})`}>
            {comments.length === 0 ? (
              <div className="text-sm text-gray-600 dark:text-gray-300 print:text-gray-700">No comments.</div>
            ) : (
              <div className="space-y-3">
                {comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="rounded-md border border-gray-200 p-3 dark:border-gray-800 print:border-gray-300"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs text-gray-500 dark:text-gray-400 print:text-gray-600">
                      <div>{comment.user?.name || 'Unknown'}</div>
                      <div>{formatIncidentDateTime(comment.created_at)}</div>
                    </div>
                    <div className="mt-2 whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 print:text-gray-900">
                      {comment.comment}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <footer className="mt-10 text-center text-xs text-gray-500 dark:text-gray-400 print:text-gray-600">
            Generated by Control Room
          </footer>
        </div>
      </main>
    
      </PageContainer>
    </div>
  );
}
