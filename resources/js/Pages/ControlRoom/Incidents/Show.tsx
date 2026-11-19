import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import IncidentDetailsCard from './components/IncidentDetailsCard';
import IncidentInfoCard from './components/IncidentInfoCard';
import IncidentCommentsCard from './components/IncidentCommentsCard';
import IncidentActionsCard from './components/IncidentActionsCard';
import EditIncidentDialog from './components/EditIncidentDialog';
import { incidentRoutes } from './incidentRoutes';
import type { IncidentShowPageProps } from './incidentTypes';

// ===================================================================
// Incident detail (master Wave 3.1, Control Room cluster)
// ===================================================================
// Five components over one typed prop - `usePage<IncidentShowPageProps>()`,
// no cast. The old body was a 500-line file that declared its own `Incident`
// interface, opened with a gradient hero banner (design contract 2.3.1 prefers
// the shared `PageHeader`), rendered its comments section as the fixed string
// "No comments yet" while the controller loaded `comments.user` on every
// request, and carried an inline `Modal` edit form on the legacy shell rather
// than the shared `Dialog` (7.2.1, banned 8.14).
//
// The three dead buttons - "Assign to User", "Add Comment", "Create Related
// Ticket" - are replaced by `IncidentActionsCard`, which drives the real
// escalate, resolve, assign, print, pdf and delete routes.
// ===================================================================

export default function IncidentShow() {
  const { auth, incident, incidentMeta, assignableUsers } = usePage<IncidentShowPageProps>().props;
  const [editOpen, setEditOpen] = useState(false);

  return (
    <AuthenticatedLayout header={`Incident #${incident.id}`} user={auth.user}>
      <Head title={`Incident #${incident.id}`} />

      <PageContainer>
        <PageHeader
          title={incident.title}
          description={`Incident #${incident.id} - full detail, timeline and actions.`}
          actions={
            <>
              <Link href={incidentRoutes.index()}>
                <Button variant="outline" className="gap-1">
                  <IconMapper name="ArrowLeft" size={16} />
                  Back to incidents
                </Button>
              </Link>
              <Button onClick={() => setEditOpen(true)} className="gap-1">
                <IconMapper name="Pencil" size={16} />
                Edit
              </Button>
            </>
          }
        />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <IncidentDetailsCard incident={incident} incidentMeta={incidentMeta} />
            <IncidentCommentsCard comments={incident.comments} />
          </div>

          <div className="space-y-6 xl:col-span-1">
            <IncidentInfoCard incident={incident} incidentMeta={incidentMeta} />
            <IncidentActionsCard incident={incident} assignableUsers={assignableUsers} />
          </div>
        </div>
      </PageContainer>

      <EditIncidentDialog
        open={editOpen}
        incident={incident}
        incidentMeta={incidentMeta}
        onClose={() => setEditOpen(false)}
      />
    </AuthenticatedLayout>
  );
}
