import React, { useState } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { PageContainer } from '@/Components/ui/page-container';
import Select from '@/Components/Select';
import InputError from '@/Components/InputError';
import IncidentBriefFields from '@/Components/Incidents/IncidentBriefFields';
import IncidentMediaUploader from '@/Components/Incidents/IncidentMediaUploader';
import { INCIDENT_BRIEF_FIELDS_BY_ACTION } from '@/lib/incidentBriefFields';
import { severityOptions, typeOptions } from '@/lib/incidentTaxonomy';
import type { IncidentUploadItem } from '@/lib/incidentMedia';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { IncidentBriefFieldKey } from '@/lib/incidentBriefFields';
import type { IncidentsCreatePageProps } from '@/types/supervisor';

type PagePropsWithCreate = PageProps & IncidentsCreatePageProps;

type IncidentCreateForm = {
  title: string;
  type: string;
  severity: string;
  description: string;
  location: string;
  cause: string;
  action_plan: string;
  client_site_id: string;
  guard_id: string;
  media: File[];
  media_captions: string[];
};

export default function IncidentsCreate() {
  const { auth, guards, sites, incidentMeta } = usePage<PagePropsWithCreate>().props;

  const [uploads, setUploads] = useState<IncidentUploadItem[]>([]);

  const { data, setData, post, processing, errors } = useForm<IncidentCreateForm>({
    title: '',
    type: '',
    severity: '',
    description: '',
    location: '',
    cause: '',
    action_plan: '',
    client_site_id: '',
    guard_id: '',
    media: [],
    media_captions: [],
  });

  const handleUploadsChange = (next: IncidentUploadItem[]) => {
    setUploads(next);
    setData({
      ...data,
      media: next.map((item) => item.file),
      media_captions: next.map((item) => item.caption),
    });
  };

  // The log action only ever captures these two fields
  // (INCIDENT_BRIEF_FIELDS_BY_ACTION.log); the guard keeps the setter typed
  // against the form rather than casting the key.
  const handleBriefChange = (field: IncidentBriefFieldKey, value: string) => {
    if (field === 'cause' || field === 'action_plan') {
      setData(field, value);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    post(safeRoute('supervisor.incidents.store'), { forceFormData: true });
  };

  return (
    <AuthenticatedLayout header="Log Incident" user={auth.user}>
      <Head title="Log Incident" />

      <PageContainer className="mx-auto max-w-4xl">
        <PageHeader
          title="Log an incident"
          description="Written straight into the shared incidents table, so the Control Room sees it immediately."
          actions={
            <Link href={safeRoute('supervisor.incidents.index')}>
              <Button variant="outline">
                <IconMapper name="ArrowLeft" size={16} className="mr-2" />
                Back to incidents
              </Button>
            </Link>
          }
        />

        <form onSubmit={submit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>What happened</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="incident-title">
                  Title <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="incident-title"
                  className="mt-1"
                  value={data.title}
                  onChange={(event) => setData('title', event.target.value)}
                  placeholder="A short summary of the incident"
                />
                <InputError message={errors.title} className="mt-1" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Select
                    label="Type"
                    name="type"
                    value={data.type}
                    onChange={(event) => setData('type', event.target.value)}
                    required
                  >
                    <option value="">Select a type</option>
                    {typeOptions(incidentMeta).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  <InputError message={errors.type} />
                </div>

                <div>
                  <Select
                    label="Severity"
                    name="severity"
                    value={data.severity}
                    onChange={(event) => setData('severity', event.target.value)}
                    required
                  >
                    <option value="">Select a severity</option>
                    {severityOptions(incidentMeta).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  <InputError message={errors.severity} />
                </div>
              </div>

              <div>
                <Label htmlFor="incident-location">
                  Location <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="incident-location"
                  className="mt-1"
                  value={data.location}
                  onChange={(event) => setData('location', event.target.value)}
                  placeholder="Where did it happen?"
                />
                <InputError message={errors.location} className="mt-1" />
              </div>

              <div>
                <Label htmlFor="incident-description">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="incident-description"
                  className="mt-1"
                  rows={5}
                  value={data.description}
                  onChange={(event) => setData('description', event.target.value)}
                  placeholder="What happened, in as much detail as the Control Room will need."
                />
                <InputError message={errors.description} className="mt-1" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Link it to a site or guard</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Select
                  label="Client site"
                  name="client_site_id"
                  value={data.client_site_id}
                  onChange={(event) => setData('client_site_id', event.target.value)}
                >
                  <option value="">No site</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>
                      {site.label}
                    </option>
                  ))}
                </Select>
                <InputError message={errors.client_site_id} />
                {sites.length === 0 ? (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">No sites are in your scope yet.</p>
                ) : null}
              </div>

              <div>
                <Select
                  label="Guard"
                  name="guard_id"
                  value={data.guard_id}
                  onChange={(event) => setData('guard_id', event.target.value)}
                >
                  <option value="">No guard</option>
                  {guards.map((guard) => (
                    <option key={guard.id} value={guard.id}>
                      {guard.label}
                    </option>
                  ))}
                </Select>
                <InputError message={errors.guard_id} />
                {guards.length === 0 ? (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">No guards are assigned to you yet.</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Brief</CardTitle>
            </CardHeader>
            <CardContent>
              <IncidentBriefFields
                fields={INCIDENT_BRIEF_FIELDS_BY_ACTION.log}
                values={{ cause: data.cause, action_plan: data.action_plan }}
                errors={errors}
                onChange={handleBriefChange}
                disabled={processing}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evidence</CardTitle>
            </CardHeader>
            <CardContent>
              <IncidentMediaUploader
                items={uploads}
                onItemsChange={handleUploadsChange}
                limits={incidentMeta.media}
                error={errors.media}
                disabled={processing}
              />
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Link href={safeRoute('supervisor.incidents.index')}>
              <Button type="button" variant="outline" className="w-full sm:w-auto">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={processing} className="w-full sm:w-auto">
              <IconMapper name="ShieldAlert" size={16} className="mr-2" />
              {processing ? 'Logging...' : 'Log incident'}
            </Button>
          </div>
        </form>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
