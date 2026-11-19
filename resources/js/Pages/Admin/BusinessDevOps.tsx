import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { EventKpis } from './BusinessDev/EventKpis';
import { SiteLookup } from './BusinessDev/SiteLookup';
import type { BusinessDevOpsProps } from './BusinessDev/types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * Business Development - the operations view.
 *
 * Two things make this page different from the dashboard it shadows, and
 * neither is a metric: it is the read-only screen, and it carries the site
 * lookup. So it renders the dashboard's own `EventKpis` block rather than a
 * second copy of the same eight tiles - a duplicate KPI row is how an ops
 * screen and a dashboard come to disagree about the month's revenue.
 *
 * The frame follows the design contract: `PageContainer` (2.2), one
 * `PageHeader` with its actions in `actions` (2.3), `StatGrid`/`StatCard` for
 * the KPI rows (8.3 / 8.4) and a `Card` per section (2.4.1). The version this
 * replaced hand-rolled all of those - a `max-w-7xl mx-auto px-4 py-6` wrapper,
 * eight `bg-gradient-to-br` tiles, a raw `<input>` and `route()` calls that
 * would throw on a stale route name.
 *
 * `summary` is required, not optional: `BusinessDevController@ops` always
 * sends it, so an optional prop here would only hide a controller regression
 * behind a row of zeroes.
 */

type Props = PageProps & BusinessDevOpsProps;

export default function BusinessDevOps() {
  const { auth, summary } = usePage<Props>().props;

  return (
    <AuthenticatedLayout header="Business Development" user={auth.user}>
      <Head title="Business Development - Operations" />

      <PageContainer>
        <PageHeader
          title="Operations"
          description="The dashboard's KPI block, plus a live lookup across the active site book."
          actions={
            <>
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.business-dev')}>
                  <IconMapper name="LayoutDashboard" size={16} className="mr-2" />
                  Overview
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
              <Button type="button" variant="outline" asChild>
                <Link href={safeRoute('admin.business-dev.settings')}>
                  <IconMapper name="Settings" size={16} className="mr-2" />
                  Settings
                </Link>
              </Button>
            </>
          }
        />

        <EventKpis summary={summary} />

        <SiteLookup />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
