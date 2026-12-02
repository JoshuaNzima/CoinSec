import { safeRoute } from '@/utils/route';
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { Button } from '@/Components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import { PageContainer } from '@/Components/ui/page-container';
import SuperAdminPageHeader from '@/Pages/SuperAdmin/SuperAdminPageHeader';
import SuperAdminActionCard from '@/Pages/SuperAdmin/SuperAdminActionCard';

export default function ControlRoomManage() {
  const [zonesOpen, setZonesOpen] = React.useState(false);
  const [zoneId, setZoneId] = React.useState('');
  return (
    <AuthenticatedLayout header="Control Room">
      <Head title="Super Admin • Manage Control Room" />
      <PageContainer>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <SuperAdminPageHeader
            title="Control Room Operations"
            description="Monitoring, incident response, alerts and operational zones."
            iconName="Monitor"
            eyebrow="OPERATIONS"
            actions={
              <>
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
              </>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <SuperAdminActionCard
              title="Monitoring"
              description="Track live site and guard operations."
              iconName="Monitor"
              href={safeRoute('control-room.monitoring')}
              category="LIVE OPERATIONS"
            />
            <SuperAdminActionCard
              title="Incidents"
              description="Review active and resolved incidents."
              iconName="AlertTriangle"
              href={safeRoute('control-room.incidents.index')}
              category="RESPONSE"
            />
            <SuperAdminActionCard
              title="Zones"
              description="Manage operational regions and assignments."
              iconName="MapPin"
              href={safeRoute('control-room.zones.index')}
              category="CONFIGURATION"
            />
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
