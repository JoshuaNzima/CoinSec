import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { EventDetailsDialog } from './EventDetailsDialog';
import { EventFormDialog } from './EventFormDialog';
import { EventInvoiceDialog } from './EventInvoiceDialog';
import { EventKpis } from './EventKpis';
import { EventsBoard } from './EventsBoard';
import type { ClientOption, EventRow, EventSummary, Paginated } from './types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Business Development - the client-event book.
 *
 * This page is the module's hub: the KPI row, the event list and the create /
 * edit / view / invoice / delete dialogs for a client event. It owns the open
 * state for all four dialogs and delegates each one to its own component, so
 * the page reads as composition rather than as nine hundred lines of markup.
 *
 * Typing is deliberate (design contract 8.9 / 8.10): the props are read from
 * `usePage<Props>()` against an interface that mirrors `BusinessDevController`,
 * so a controller change that drops a prop is a compile error here rather than
 * an `undefined` on screen.
 *
 * The file lives at `Admin/BusinessDev/Dashboard.tsx`, beside the components it
 * composes, rather than at `Admin/BusinessDev.tsx`. The flat name was the
 * module's only page outside its own folder, and it read as though
 * `Admin/BusinessDev` were a page when it is in fact the module; the Ops page,
 * the settings page and every K9 page already sit inside their module folder.
 */

interface BusinessDevProps {
  summary: EventSummary;
  events: Paginated<EventRow>;
  clients: ClientOption[];
  /** Option lists from `ClientEvent`, so the form cannot offer an invalid value. */
  categories: string[];
  statuses: string[];
  billingTypes: string[];
}

type Props = PageProps & BusinessDevProps;

export default function BusinessDevDashboard() {
  const { auth, summary, events, clients, categories, statuses, billingTypes } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [viewing, setViewing] = useState<EventRow | null>(null);
  const [invoicing, setInvoicing] = useState<EventRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EventRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.events.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  return (
    <AuthenticatedLayout header="Business Development" user={auth.user}>
      <Head title="Business Development" />

      <PageContainer>
        <PageHeader
          title="Business Development"
          description="Client events, the K9 teams they run and the revenue they are expected to earn."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                New event
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.business-dev.ops')}>
                  <IconMapper name="Activity" size={16} className="mr-2" />
                  Operations
                </Link>
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.business-dev.contracts.index')}>
                  <IconMapper name="FileText" size={16} className="mr-2" />
                  Contracts
                </Link>
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.business-dev.k9.dashboard')}>
                  <IconMapper name="Shield" size={16} className="mr-2" />
                  K9 unit
                </Link>
              </Button>
            </>
          }
        />

        <EventKpis summary={summary} />

        <EventsBoard
          events={events}
          clients={clients}
          onCreate={() => setCreateOpen(true)}
          onView={(event) => setViewing(event)}
          onEdit={(event) => setEditing(event)}
          onInvoice={(event) => setInvoicing(event)}
          onDelete={(event) => setPendingDelete(event)}
        />
      </PageContainer>

      <EventFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clients={clients}
        categories={categories}
        statuses={statuses}
        billingTypes={billingTypes}
      />

      {editing ? (
        <EventFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          clients={clients}
          categories={categories}
          statuses={statuses}
          billingTypes={billingTypes}
          event={editing}
        />
      ) : null}

      {viewing ? (
        <EventDetailsDialog
          key={viewing.id}
          open
          onOpenChange={(open) => {
            if (!open) setViewing(null);
          }}
          event={viewing}
          clients={clients}
          onEdit={(event) => setEditing(event)}
          onInvoice={(event) => setInvoicing(event)}
        />
      ) : null}

      {invoicing ? (
        <EventInvoiceDialog
          key={invoicing.id}
          open
          onOpenChange={(open) => {
            if (!open) setInvoicing(null);
          }}
          event={invoicing}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Delete event "${pendingDelete?.title ?? ''}"?`}
        description="The event is removed from the book. Any invoice already raised from it is kept."
        confirmLabel="Delete event"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
