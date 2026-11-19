import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import ScanLockBanner from '@/Components/Patrols/ScanLockBanner';
import ScanTable from '@/Components/Patrols/ScanTable';
import { formatDateTime } from '@/lib/statusBadges';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { PatrolCheckpoint, PatrolSite, PatrolsIndexPageProps } from '@/types/supervisor';

type PagePropsWithPatrols = PageProps & PatrolsIndexPageProps;

/** Which checkpoint chip to show: scanned today, overdue, or never scanned. */
function checkpointState(checkpoint: PatrolCheckpoint): { label: string; variant: 'success' | 'warning' | 'outline' } {
  if (checkpoint.is_scanned_today) {
    return { label: `Scanned ${checkpoint.scans_today}x today`, variant: 'success' };
  }

  if (checkpoint.last_scanned_at) {
    return { label: 'Not scanned today', variant: 'warning' };
  }

  return { label: 'Never scanned', variant: 'outline' };
}

export default function PatrolsIndex() {
  const { auth, sites, stats, recentScans, scanLock } = usePage<PagePropsWithPatrols>().props;

  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <AuthenticatedLayout header="Patrols" user={auth.user}>
      <Head title="Patrols" />

      <PageContainer>
        <PageHeader
          title="Patrols"
          description="Checkpoints across the sites you manage, and the scans your team has recorded against them."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link href={safeRoute('supervisor.patrols.history')}>
                <Button variant="outline">
                  <IconMapper name="History" size={16} className="mr-2" />
                  My scan history
                </Button>
              </Link>
              <Button onClick={() => setScannerOpen(true)}>
                <IconMapper name="QrCode" size={16} className="mr-2" />
                Scan a checkpoint
              </Button>
            </div>
          }
        />

        {scanLock ? <ScanLockBanner lock={scanLock} /> : null}

        <StatGrid>
          <StatCard
            icon={<IconMapper name="Building2" size={20} />}
            title="Sites"
            value={stats.sites}
            subtitle="In your scope"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="MapPin" size={20} />}
            title="Checkpoints"
            value={stats.checkpoints}
            subtitle="Active checkpoints"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle2" size={20} />}
            title="Scanned today"
            value={stats.scanned_today}
            subtitle={`${stats.not_scanned_today} still outstanding`}
            color="green"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Scans today"
            value={stats.scans_today}
            subtitle="Total scan events"
            color="amber"
          />
        </StatGrid>

        {sites.length === 0 ? (
          <Card>
            <CardContent>
              <EmptyState
                title="No sites in your scope"
                description="Checkpoints appear here once you are assigned to a site with patrol points configured."
                icon={<IconMapper name="MapPin" size={28} />}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {sites.map((site: PatrolSite) => (
              <Card key={site.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="truncate">{site.name}</CardTitle>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {site.client ?? 'No client'}
                        {site.address ? ` - ${site.address}` : ''}
                      </p>
                    </div>
                    <Link href={safeRoute('supervisor.patrols.site', { site: site.id })}>
                      <Button size="sm" variant="outline">
                        <IconMapper name="Eye" size={14} className="mr-1.5" />
                        Open site
                      </Button>
                    </Link>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                    <Badge variant={site.scanned_today > 0 ? 'success' : 'secondary'}>
                      {site.scanned_today}/{site.checkpoint_count} scanned today
                    </Badge>
                    <span>Last scan: {site.last_scanned_at ? formatDateTime(site.last_scanned_at) : 'never'}</span>
                  </div>

                  {site.checkpoints.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-gray-300 p-4 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
                      No active checkpoints are configured for this site.
                    </p>
                  ) : (
                    <ul className="divide-y divide-gray-200 dark:divide-gray-800">
                      {site.checkpoints.map((checkpoint) => {
                        const state = checkpointState(checkpoint);

                        return (
                          <li key={checkpoint.id} className="flex items-start justify-between gap-3 py-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                                {checkpoint.name}
                              </p>
                              <p className="font-mono text-xs text-gray-500 dark:text-gray-400">{checkpoint.code}</p>
                            </div>
                            <Badge variant={state.variant}>{state.label}</Badge>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Recent scans</CardTitle>
          </CardHeader>
          <CardContent>
            <ScanTable scans={recentScans} />
          </CardContent>
        </Card>
      </PageContainer>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} activeScan={scanLock} />
    </AuthenticatedLayout>
  );
}
