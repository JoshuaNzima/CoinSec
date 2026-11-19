import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import IncidentActionDialog from '@/Components/Incidents/IncidentActionDialog';
import IncidentMediaAttachPanel from '@/Components/Incidents/IncidentMediaAttachPanel';
import IncidentMediaGallery from '@/Components/Incidents/IncidentMediaGallery';
import IncidentTimeline from '@/Components/Incidents/IncidentTimeline';
import { severityLabel, statusLabel, typeLabel } from '@/lib/incidentTaxonomy';
import { formatDateTime, incidentStatusVariant, severityVariant } from '@/lib/statusBadges';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { Incident, IncidentMedia, IncidentStage } from '@/types/incidents';
import type { IncidentShowPageProps } from '@/types/supervisor';

type PagePropsWithIncident = PageProps & IncidentShowPageProps;

/** A labelled block of narrative text, rendered only when it has content. */
interface BriefEntry {
  label: string;
  value?: string | null;
}

export default function IncidentsShow() {
  const { auth, incident, mediaByStage, incidentMeta } = usePage<PagePropsWithIncident>().props;

  const [escalateOpen, setEscalateOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const model = incident as Incident;
  const isClosed = model.status === 'resolved' || model.status === 'closed';

  const countsByStage: Record<IncidentStage, number> = {
    logged: mediaByStage.logged?.length ?? 0,
    escalated: mediaByStage.escalated?.length ?? 0,
    resolved: mediaByStage.resolved?.length ?? 0,
  };

  const briefEntries: BriefEntry[] = [
    { label: 'Root cause', value: model.cause },
    { label: 'Action plan', value: model.action_plan },
    { label: 'Escalation brief', value: model.escalation_brief },
    { label: 'Resolution summary', value: model.resolution_summary },
  ].filter((entry) => Boolean(entry.value));

  const removeMedia = (media: IncidentMedia) => {
    router.delete(safeRoute('supervisor.incidents.media.destroy', { media: media.id }), {
      preserveScroll: true,
      onStart: () => setDeletingId(media.id),
      onFinish: () => setDeletingId(null),
    });
  };

  return (
    <AuthenticatedLayout header="Incident" user={auth.user}>
      <Head title={model.title} />

      <PageContainer>
        <PageHeader
          title={model.title}
          description={`${typeLabel(incidentMeta, model.type)} - logged ${formatDateTime(model.logged_at ?? model.created_at)}`}
          actions={
            <div className="flex flex-wrap gap-2">
              <Link href={safeRoute('supervisor.incidents.index')}>
                <Button variant="outline">
                  <IconMapper name="ArrowLeft" size={16} className="mr-2" />
                  Back
                </Button>
              </Link>
              <a href={safeRoute('supervisor.incidents.pdf', { incident: model.id })}>
                <Button variant="outline">
                  <IconMapper name="FileText" size={16} className="mr-2" />
                  PDF
                </Button>
              </a>
              <Link href={safeRoute('supervisor.incidents.print', { incident: model.id })}>
                <Button variant="outline">
                  <IconMapper name="Printer" size={16} className="mr-2" />
                  Print
                </Button>
              </Link>
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={severityVariant(model.severity)}>{severityLabel(incidentMeta, model.severity)}</Badge>
          <Badge variant={incidentStatusVariant(model.status)}>{statusLabel(incidentMeta, model.status)}</Badge>
          {model.escalation_level > 0 ? <Badge variant="outline">Level {model.escalation_level}</Badge> : null}
          {model.location ? (
            <span className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
              <IconMapper name="MapPin" size={14} />
              {model.location}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>What happened</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">
                  {model.description ?? 'No description was captured.'}
                </p>
              </CardContent>
            </Card>

            {briefEntries.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>Brief</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {briefEntries.map((entry) => (
                    <div key={entry.label}>
                      <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{entry.label}</h4>
                      <p className="mt-1 whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">{entry.value}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle>Evidence</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <IncidentMediaGallery
                  mediaByStage={mediaByStage}
                  stages={incidentMeta.stages}
                  onDelete={removeMedia}
                  deletingId={deletingId}
                />

                <IncidentMediaAttachPanel
                  submitUrl={safeRoute('supervisor.incidents.media.store', { incident: model.id })}
                  limits={incidentMeta.media}
                  stages={incidentMeta.stages}
                  countsByStage={countsByStage}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <IncidentTimeline comments={model.comments ?? []} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isClosed ? (
                  <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-200">
                    <div className="flex items-center gap-2 font-medium">
                      <IconMapper name="CheckCircle2" size={16} />
                      This incident is closed
                    </div>
                    <p className="mt-1">
                      Resolved {formatDateTime(model.resolved_at)}
                      {model.resolvedBy?.name ? ` by ${model.resolvedBy.name}` : ''}.
                    </p>
                  </div>
                ) : (
                  <>
                    <Button className="w-full" onClick={() => setEscalateOpen(true)}>
                      <IconMapper name="ArrowRight" size={16} className="mr-2" />
                      Escalate
                    </Button>
                    <Button variant="outline" className="w-full" onClick={() => setResolveOpen(true)}>
                      <IconMapper name="CheckCircle2" size={16} className="mr-2" />
                      Resolve
                    </Button>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Escalating alerts the Control Room. Resolving records who closed the incident and when.
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>People and place</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  <DetailRow label="Reported by" value={model.reporter?.name} />
                  <DetailRow label="Assigned to" value={model.assignedTo?.name} />
                  <DetailRow label="Guard" value={model.guardRelation?.name} />
                  <DetailRow label="Site" value={model.clientSite?.name} />
                  <DetailRow label="Client" value={model.client?.name} />
                  <DetailRow label="Resolved by" value={model.resolvedBy?.name} />
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Reference</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  <DetailRow label="Incident" value={`#${model.id}`} />
                  <DetailRow label="Logged" value={formatDateTime(model.logged_at ?? model.created_at)} />
                  <DetailRow label="Last updated" value={formatDateTime(model.updated_at)} />
                  <DetailRow label="Resolved" value={model.resolved_at ? formatDateTime(model.resolved_at) : null} />
                </dl>
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>

      <IncidentActionDialog
        open={escalateOpen}
        onOpenChange={setEscalateOpen}
        action="escalate"
        submitUrl={safeRoute('supervisor.incidents.escalate', { incident: model.id })}
        limits={incidentMeta.media}
        existingCount={countsByStage.escalated}
      />

      <IncidentActionDialog
        open={resolveOpen}
        onOpenChange={setResolveOpen}
        action="resolve"
        submitUrl={safeRoute('supervisor.incidents.resolve', { incident: model.id })}
        limits={incidentMeta.media}
        existingCount={countsByStage.resolved}
      />
    </AuthenticatedLayout>
  );
}

/** One `label: value` line, hidden entirely when there is no value. */
function DetailRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) {
    return null;
  }

  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="text-right font-medium text-gray-900 dark:text-gray-100">{value}</dd>
    </div>
  );
}
