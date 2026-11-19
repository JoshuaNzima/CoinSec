import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { ConfirmDialog } from '@/Components/ui/ConfirmDialog';
import ClientSummaryCard from './components/ClientSummaryCard';
import ClientSitesPanel from './components/ClientSitesPanel';
import GuardAssignCard from './components/GuardAssignCard';
import SiteAssignmentsCard from './components/SiteAssignmentsCard';
import SupervisorAssignCard from './components/SupervisorAssignCard';
import SiteQrDialog from './components/SiteQrDialog';
import { useClientQr } from './useClientQr';
import { useClientAssignments } from './useClientAssignments';
import { assignedGuardCount } from './clientDisplay';
import type { ClientShowPageProps } from './clientTypes';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Client detail (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is now a shell: it reads its four server props through a typed
// `usePage<ClientShowPageProps>()` (no cast, core 1.1), holds the one piece of
// state that is genuinely the page's - the active tab - and composes six
// components plus the two dialogs.
//
// The old body's three broken actions are gone with it. "Assign Guard" posted
// `site_id` to `clients.assign-guard-site`, which is not a registered route;
// "Remove" for a guard posted to `clients.unassign-guard`, likewise
// unregistered; and the sergeant card posted to `clients.assign-sergeant`,
// whose controller method exists nowhere in the repository. Removing a guard
// now closes the assignment through the route that exists, and the sergeant
// step - which had no column to store it and no action to run it - is gone.
// ===================================================================

type ClientTab = 'sites' | 'assignments';

const TABS: ReadonlyArray<{ value: ClientTab; label: string }> = [
  { value: 'sites', label: 'Sites & QR Codes' },
  { value: 'assignments', label: 'Assignments' },
];

function tabClass(isActive: boolean): string {
  return `shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
    isActive
      ? 'border-coin-600 text-coin-700 dark:border-coin-400 dark:text-coin-400'
      : 'border-transparent text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
  }`;
}

export default function ClientShow() {
  const { client, guards, supervisors, assignmentsBySite } = usePage<ClientShowPageProps>().props;
  const [tab, setTab] = React.useState<ClientTab>('sites');

  const qr = useClientQr();
  const assignments = useClientAssignments(client.id);

  const sites = client.sites ?? [];
  const guardCount = assignedGuardCount(assignmentsBySite);

  return (
    <AuthenticatedLayout header={`Client • ${client.name}`}>
      <Head title={client.name} />

      <PageContainer>
        <PageHeader title={`Client • ${client.name}`} />
        <ClientSummaryCard client={client} />

        <div className="-mb-px flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
          {TABS.map((entry) => (
            <button key={entry.value} type="button" className={tabClass(tab === entry.value)} onClick={() => setTab(entry.value)}>
              {entry.label}
              {entry.value === 'assignments' && guardCount > 0 ? ` (${guardCount})` : ''}
            </button>
          ))}
        </div>

        {tab === 'sites' ? (
          <ClientSitesPanel
            sites={sites}
            onViewQr={qr.view}
            onDownloadQr={qr.download}
            onPrintQr={qr.print}
          />
        ) : (
          <div className="space-y-4 sm:space-y-6">
            <GuardAssignCard
              sites={sites}
              guards={guards}
              clientSiteId={assignments.guardForm.data.client_site_id}
              guardId={assignments.guardForm.data.guard_id}
              processing={assignments.guardForm.processing}
              error={assignments.guardForm.error}
              onSiteChange={(value) => assignments.guardForm.setData('client_site_id', value)}
              onGuardChange={(value) => assignments.guardForm.setData('guard_id', value)}
              onSubmit={assignments.submitGuard}
            />

            <SiteAssignmentsCard
              sites={sites}
              assignmentsBySite={assignmentsBySite}
              onRequestRemoval={assignments.requestRemoval}
            />

            <SupervisorAssignCard
              supervisors={supervisors}
              supervisorId={assignments.supervisorForm.data.supervisor_id}
              assignedName={client.supervisor?.name ?? null}
              hasSupervisor={Boolean(client.supervisor_id)}
              processing={assignments.supervisorForm.processing}
              clearing={assignments.clearingSupervisor}
              error={assignments.supervisorForm.error}
              onChange={(value) => assignments.supervisorForm.setData('supervisor_id', value)}
              onSubmit={assignments.submitSupervisor}
              onClear={assignments.unassignSupervisor}
            />
          </div>
        )}
      </PageContainer>

      <SiteQrDialog open={qr.open} qrUrl={qr.qrUrl} siteName={qr.siteName} onClose={qr.close} />

      <ConfirmDialog
        open={assignments.pendingRemoval !== null}
        onOpenChange={(open) => {
          if (!open) assignments.cancelRemoval();
        }}
        title={
          assignments.pendingRemoval
            ? `Remove ${assignments.pendingRemoval.guardName} from ${assignments.pendingRemoval.siteName}?`
            : 'Remove assignment'
        }
        description="The guard stops being assigned to this site. Their assignment history is kept."
        confirmLabel="Remove"
        onConfirm={assignments.confirmRemoval}
      />
    </AuthenticatedLayout>
  );
}
