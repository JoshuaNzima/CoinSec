import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';

export default function ControlRoomManage() {
  const [zonesOpen, setZonesOpen] = React.useState(false);
  const [zoneId, setZoneId] = React.useState('');
  return (
    <AuthenticatedLayout header="Control Room">
      <Head title="Super Admin • Manage Control Room" />
      <PageContainer>
        <PageHeader title={'Control Room'} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Manage Control Room</h1>
              <p className="text-sm text-gray-600 dark:text-gray-300">Monitoring, incidents, alerts and zones</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href={safeRoute('superadmin.control-room.index')}>
                  <IconMapper name="ArrowLeft" className="mr-2" />
                  Back
                </Link>
              </Button>
              <Button onClick={() => setZonesOpen(true)} className="flex items-center gap-2">
                <IconMapper name="Settings" />
                Zone Quick Controls
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <IconMapper name="Monitor" />
                <div className="font-medium text-gray-900 dark:text-gray-100">Monitoring</div>
              </div>
              <div className="mt-3">
                <Button asChild>
                  <Link href={safeRoute('control-room.monitoring')}>Open</Link>
                </Button>
              </div>
            </Card>
            <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <IconMapper name="AlertTriangle" />
                <div className="font-medium text-gray-900 dark:text-gray-100">Incidents</div>
              </div>
              <div className="mt-3">
                <Button asChild>
                  <Link href={safeRoute('control-room.incidents.index')}>Open</Link>
                </Button>
              </div>
            </Card>
            <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <IconMapper name="MapPin" />
                <div className="font-medium text-gray-900 dark:text-gray-100">Zones</div>
              </div>
              <div className="mt-3">
                <Button asChild>
                  <Link href={safeRoute('control-room.zones.index')}>Open</Link>
                </Button>
              </div>
            </Card>
          </div>
        </div>
        <Dialog open={zonesOpen} onOpenChange={setZonesOpen}>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Zone Quick Controls</DialogTitle>
            </DialogHeader>
            <DialogBody className="space-y-3">
              <div>
                <label className="block text-sm">Zone ID</label>
                <input
                  value={zoneId}
                  onChange={(e) => setZoneId(e.target.value)}
                  className="mt-1 w-full rounded-md border px-3 py-2 dark:bg-gray-900 dark:border-gray-700"
                  placeholder="e.g. 5"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Button asChild disabled={!zoneId} className="w-full">
                  <Link href={safeRoute('control-room.zones.assign', { zone: zoneId || 0 })}>Assign</Link>
                </Button>
                <Button asChild variant="outline" disabled={!zoneId} className="w-full">
                  <Link href={safeRoute('control-room.zones.reports', { zone: zoneId || 0 })}>Reports</Link>
                </Button>
                <Button asChild variant="outline" disabled={!zoneId} className="w-full">
                  <Link href={safeRoute('control-room.zones.map', { zone: zoneId || 0 })}>Map</Link>
                </Button>
                <Button asChild variant="outline" disabled={!zoneId} className="w-full">
                  <Link href={safeRoute('control-room.zones.index')}>All Zones</Link>
                </Button>
              </div>
            </DialogBody>

            <DialogFooter>
              <Button variant="outline" onClick={() => setZonesOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
