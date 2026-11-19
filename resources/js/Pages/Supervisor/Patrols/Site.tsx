import React, { useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import ScannerModal from '@/Components/Scanner/ScannerModal';
import ScanLockBanner from '@/Components/Patrols/ScanLockBanner';
import ScanTable from '@/Components/Patrols/ScanTable';
import { formatDateTime } from '@/lib/statusBadges';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { PatrolCheckpoint, PatrolSitePageProps } from '@/types/supervisor';

type PagePropsWithSite = PageProps & PatrolSitePageProps;

export default function PatrolSite() {
  const { auth, site, checkpoints, stats, scans, scanLock } = usePage<PagePropsWithSite>().props;

  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <AuthenticatedLayout header={site.name} user={auth.user}>
      <Head title={`${site.name} patrols`} />

      <PageContainer>
        <PageHeader
          title={site.name}
          description={[site.client, site.address].filter(Boolean).join(' - ') || 'Checkpoint scans for this site'}
          actions={
            <div className="flex flex-wrap gap-2">
              <Link href={safeRoute('supervisor.patrols.index')}>
                <Button variant="outline">
                  <IconMapper name="ArrowLeft" size={16} className="mr-2" />
                  All patrols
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
            icon={<IconMapper name="MapPin" size={20} />}
            title="Checkpoints"
            value={stats.checkpoints}
            subtitle={`${stats.active_checkpoints} active`}
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle2" size={20} />}
            title="Scanned today"
            value={stats.scanned_today}
            subtitle={`of ${stats.checkpoints} checkpoints`}
            color="green"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Scans today"
            value={stats.scans_today}
            subtitle="Total scan events"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="History" size={20} />}
            title="Recorded scans"
            value={scans.total}
            subtitle="All time on this site"
            color="blue"
          />
        </StatGrid>

        <Card>
          <CardHeader>
            <CardTitle>Checkpoints</CardTitle>
          </CardHeader>
          <CardContent>
            {checkpoints.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300">
                No checkpoints are configured for this site yet.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {checkpoints.map((checkpoint: PatrolCheckpoint) => (
                  <li
                    key={checkpoint.id}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-gray-100">{checkpoint.name}</p>
                        <p className="font-mono text-xs text-gray-500 dark:text-gray-400">{checkpoint.code}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {checkpoint.type ? <Badge variant="outline">{checkpoint.type}</Badge> : null}
                        <Badge variant={checkpoint.is_scanned_today ? 'success' : 'warning'}>
                          {checkpoint.is_scanned_today ? 'Scanned today' : 'Not scanned today'}
                        </Badge>
                      </div>
                    </div>

                    {checkpoint.description ? (
                      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">{checkpoint.description}</p>
                    ) : null}

                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
                      <div>
                        <dt className="font-medium text-gray-700 dark:text-gray-300">Last scan</dt>
                        <dd>{checkpoint.last_scanned_at ? formatDateTime(checkpoint.last_scanned_at) : 'Never'}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-gray-700 dark:text-gray-300">Scans today</dt>
                        <dd>{checkpoint.scans_today}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-gray-700 dark:text-gray-300">Scan radius</dt>
                        <dd>{checkpoint.scan_radius_meters} m</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-gray-700 dark:text-gray-300">Photo required</dt>
                        <dd>{checkpoint.requires_photo ? 'Yes' : 'No'}</dd>
                      </div>
                    </dl>

                    {checkpoint.is_active === false ? (
                      <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                        This checkpoint is inactive and is not part of today's round.
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scan history</CardTitle>
          </CardHeader>
          <CardContent>
            <ScanTable
              scans={scans.data}
              showSite={false}
              emptyDescription="No scans have been recorded on this site yet."
            />
          </CardContent>
          <Pagination
            currentPage={scans.current_page}
            lastPage={scans.last_page}
            total={scans.total}
            perPage={scans.per_page}
            from={scans.from ?? undefined}
            to={scans.to ?? undefined}
            baseUrl={safeRoute('supervisor.patrols.site', { site: site.id })}
          />
        </Card>
      </PageContainer>

      <ScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} activeScan={scanLock} />
    </AuthenticatedLayout>
  );
}
