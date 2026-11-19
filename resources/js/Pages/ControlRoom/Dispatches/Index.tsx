import React, { useMemo, useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import DispatchStatsGrid from './components/DispatchStatsGrid';
import OpenDispatchesList from './components/OpenDispatchesList';
import RecentDispatchesList from './components/RecentDispatchesList';
import CreateDispatchDialog from './components/CreateDispatchDialog';
import ReturnDispatchDialog from './components/ReturnDispatchDialog';
import { dispatchStats } from './dispatchDisplay';
import type { DispatchIndexPageProps } from './dispatchTypes';

// ===================================================================
// Vehicle dispatches (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is now a shell. It reads its props through a typed
// `usePage<DispatchIndexPageProps>()` (no cast, core 1.1), derives its KPI
// figures once, and composes one component per board plus the two dialogs.
//
// Four defects the old body carried are gone with it:
//
//  1. Its `Props` interface declared `auth?: any` and read the payload through a
//     defaulted destructure, which is where 25 of the module's remaining casts
//     sat - the largest single concentration left in Control Room. The typed
//     props remove every one.
//  2. Both dialogs were declared below the page in the same file and mounted on
//     the legacy `@/Components/Modal` shell rather than the shared `Dialog`
//     (design contract 7.2.1, banned 8.14), and each posted through a raw
//     route call rather than the resolved route map (core 5.1).
//  3. The page wrapped itself in `py-6` plus `max-w-7xl mx-auto px-4 sm:px-6
//     lg:px-8`, re-applying the gutters and cap `AppShellLayout` already owns -
//     the double-gutter the contract exists to remove (2.1-2.2). It opens with
//     `PageContainer` and one `PageHeader` now.
//  4. The headings were hand-rolled `h2` tags with their own font and colour
//     pair; they are `CardTitle` in the list components.
//
// The controller also no longer sends a partial `auth` prop, which used to
// override the shared one with `{ user: { name } }` and so blank the sidebar's
// role-derived navigation on this one page.
// ===================================================================

export default function DispatchesIndex() {
  const { auth, openDispatches, recentDispatches, vehicles, drivers, sites } = usePage<DispatchIndexPageProps>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [returnDispatchId, setReturnDispatchId] = useState<number | null>(null);

  const stats = useMemo(
    () => dispatchStats(openDispatches, recentDispatches, vehicles.length),
    [openDispatches, recentDispatches, vehicles.length],
  );

  const openReturnDialog = (dispatchId: number) => setReturnDispatchId(dispatchId);
  const closeReturnDialog = () => setReturnDispatchId(null);

  return (
    <AuthenticatedLayout header="Vehicle Dispatches" user={auth.user}>
      <Head title="Vehicle Dispatches" />

      <PageContainer>
        <PageHeader
          title="Vehicle Dispatches"
          description="Create, track and close vehicle dispatches."
          actions={
            <Button onClick={() => setCreateOpen(true)} className="gap-1">
              <IconMapper name="Plus" size={16} />
              New Dispatch
            </Button>
          }
        />

        <DispatchStatsGrid stats={stats} />

        <OpenDispatchesList rows={openDispatches} onRecordReturn={openReturnDialog} />

        <RecentDispatchesList rows={recentDispatches} />
      </PageContainer>

      <CreateDispatchDialog
        open={createOpen}
        vehicles={vehicles}
        drivers={drivers}
        sites={sites}
        onClose={() => setCreateOpen(false)}
      />

      <ReturnDispatchDialog open={returnDispatchId !== null} dispatchId={returnDispatchId} onClose={closeReturnDialog} />
    </AuthenticatedLayout>
  );
}
