import React from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import IncidentEditFields from './components/IncidentEditFields';
import { incidentSiteLabel } from './incidentDisplay';
import { incidentToEditForm, type EditIncidentFormValues } from './incidentForm';
import { incidentRoutes } from './incidentRoutes';
import { useSiteSearch } from './useSiteSearch';
import type { IncidentEditPageProps } from './incidentTypes';

// ===================================================================
// Incident edit page (master Wave 3.1, Control Room cluster)
// ===================================================================
// The standalone edit screen. The detail page's dialog and this page now bind
// the same `IncidentEditFields` over the same `EditIncidentFormValues`, so an
// edit made either way looks and behaves the same - the old Edit.tsx carried its
// own copy of all six fields in a second style, one with the shared Radix
// `Select` and one with a native `<select>`, and its own third copy of the site
// search.
//
// The site picker opens on the incident's current site through `resetTo`, so a
// supervisor editing a linked incident sees what it is linked to rather than an
// empty search box.
// ===================================================================

export default function IncidentEdit() {
  const { auth, incident, incidentMeta } = usePage<IncidentEditPageProps>().props;

  const { data, setData, put, processing, errors } = useForm<EditIncidentFormValues>(incidentToEditForm(incident));

  const site = useSiteSearch({
    initialName: incidentSiteLabel(incident),
    onSelect: (option) => setData('client_site_id', String(option.id)),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    put(incidentRoutes.update(incident.id));
  };

  return (
    <AuthenticatedLayout header={`Edit Incident #${incident.id}`} user={auth.user}>
      <Head title={`Edit Incident #${incident.id}`} />

      <PageContainer>
        <PageHeader
          title="Edit Incident"
          description={`Update the record for incident #${incident.id}.`}
          actions={
            <Link href={incidentRoutes.show(incident.id)}>
              <Button variant="outline" className="gap-1">
                <IconMapper name="ArrowLeft" size={16} />
                Back to incident
              </Button>
            </Link>
          }
        />

        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Incident Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              <IncidentEditFields binding={{ data, setData, errors }} incidentMeta={incidentMeta} site={site} />

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Link href={incidentRoutes.show(incident.id)}>
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={processing} className="w-full sm:w-auto">
                  {processing ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
