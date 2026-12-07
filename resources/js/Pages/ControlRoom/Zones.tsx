import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { ActionTile } from '@/Components/ui/ActionTile';
import IconMapper from '@/Components/IconMapper';
import ZoneStatsGrid from './Zones/components/ZoneStatsGrid';
import ZoneCard from './Zones/components/ZoneCard';
import ZoneFormDialog from './Zones/components/ZoneFormDialog';
import QuickAssignDialog from './Zones/components/QuickAssignDialog';
import { zoneRoutes } from './Zones/zoneRoutes';
import type { ZoneCommanderOption, ZoneGuardOption, ZoneRow, ZoneSiteOption, ZoneStatus } from './types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { showConfirm } from '@/Components/ui/dialog-service';


/** The status filter's value: any zone status, or everything. */
type StatusFilter = 'all' | ZoneStatus;

interface ZonesPageProps {
  zones?: ZoneRow[];
  commanders?: ZoneCommanderOption[];
  sites?: ZoneSiteOption[];
  guards?: ZoneGuardOption[];
}

/**
 * Zone Management - the Control Room zones index.
 *
 * The controller sends the full list already mapped (`ZoneController::index`),
 * so this page holds no query of its own: it sums the per-zone figures for the
 * stat cards, filters the list client-side and hands each row to `ZoneCard`.
 * The create/edit form and the quick-assign dialog own their own `useForm`, so
 * the page keeps only the open/closed state they are toggled with.
 */
const Zones = ({ zones = [], commanders = [], sites = [], guards = [] }: ZonesPageProps) => {
  const [isFormOpen, setFormOpen] = React.useState(false);
  const [editingZone, setEditingZone] = React.useState<ZoneRow | null>(null);
  const [quickAssignZone, setQuickAssignZone] = React.useState<ZoneRow | null>(null);
  const [recalculatingId, setRecalculatingId] = React.useState<number | null>(null);
  const [isRecalculatingAll, setRecalculatingAll] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('all');

  const openCreate = () => {
    setEditingZone(null);
    setFormOpen(true);
  };

  const openEdit = (zone: ZoneRow) => {
    setEditingZone(zone);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingZone(null);
  };

  const handleDelete = async (zone: ZoneRow) => {
    if (!await showConfirm(`Delete zone "${zone.name}"?`)) return;
    router.delete(zoneRoutes.destroy(zone.id));
  };

  const handleRecalculate = (zoneId: number) => {
    setRecalculatingId(zoneId);
    router.post(
      zoneRoutes.recalculate(zoneId),
      {},
      {
        preserveScroll: true,
        preserveState: true,
        onFinish: () => setRecalculatingId(null),
      },
    );
  };

  const handleRecalculateAll = () => {
    setRecalculatingAll(true);
    router.post(
      zoneRoutes.recalculateAll(),
      {},
      {
        preserveScroll: true,
        preserveState: true,
        onFinish: () => setRecalculatingAll(false),
      },
    );
  };

  const query = search.trim().toLowerCase();
  const visibleZones = zones
    .filter((zone) => (statusFilter === 'all' ? true : zone.status === statusFilter))
    .filter((zone) =>
      query ? zone.name.toLowerCase().includes(query) || zone.code.toLowerCase().includes(query) : true,
    );
  const sitesForManualReview = sites.filter((site) => site.status === 'active' && !site.zone_id);

  const firstZoneId = zones[0]?.id ?? 1;
  const openManualReview = () => {
    const zoneToEdit = zones.find((zone) => zone.status === 'active') ?? zones[0];
    if (zoneToEdit) {
      openEdit(zoneToEdit);
    } else {
      openCreate();
    }
  };

  return (
    <AuthenticatedLayout header="Zone Management">
      <Head title="Zone Management" />
      <PageContainer>
        <PageHeader title={'Zone Management'} />

        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 via-red-600 to-rose-600 text-white shadow-2xl">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-20" />
            <div className="relative p-6 sm:p-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-white/10 rounded-xl backdrop-blur-sm">
                    <IconMapper name="Map" size={32} />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold">Zone Management</h1>
                    <p className="text-red-100 mt-1">Manage zones, assignments, and coverage</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="px-4 py-2 bg-white/10 rounded-lg backdrop-blur-sm">
                    <p className="text-xs text-red-200">Total Zones</p>
                    <p className="text-lg font-semibold">{zones.length}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ZoneStatsGrid zones={zones} />

          {sitesForManualReview.length > 0 && (
            <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
              <CardHeader>
                <h2 className="flex items-center gap-2 text-base font-semibold text-amber-900 dark:text-amber-200">
                  <IconMapper name="AlertTriangle" size={18} />
                  Sites needing zone review ({sitesForManualReview.length})
                </h2>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  These active sites are not assigned to a zone. Check their coordinates and boundary matches, then
                  assign them manually if needed.
                </p>
                <ul className="grid gap-2 text-sm sm:grid-cols-2">
                  {sitesForManualReview.slice(0, 8).map((site) => {
                    const hasCoordinates =
                      site.latitude !== null &&
                      site.latitude !== undefined &&
                      site.longitude !== null &&
                      site.longitude !== undefined;

                    return (
                      <li
                        key={site.id}
                        className="flex items-center justify-between gap-2 text-amber-950 dark:text-amber-100"
                      >
                        <span className="truncate">{site.name}</span>
                        <span className="shrink-0 text-xs text-amber-800 dark:text-amber-300">
                          {hasCoordinates ? 'No unique boundary match' : 'Missing coordinates'}
                        </span>
                      </li>
                    );
                  })}
                  {sitesForManualReview.length > 8 && (
                    <li className="text-amber-800 dark:text-amber-300">and {sitesForManualReview.length - 8} more</li>
                  )}
                </ul>
                <Button type="button" variant="outline" onClick={openManualReview}>
                  Review zone assignments
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <ActionTile
              icon={<IconMapper name="Plus" size={18} />}
              title="Add Zone"
              description="Create new zone"
              color="bg-red-600"
              onClick={openCreate}
            />
            <ActionTile
              icon={<IconMapper name="UserPlus" size={18} />}
              title="Assign Guards"
              description="Zone assignments"
              color="bg-blue-600"
              href={zoneRoutes.assign(firstZoneId)}
            />
            <ActionTile
              icon={<IconMapper name="BarChart3" size={18} />}
              title="Zone Reports"
              description="View analytics"
              color="bg-emerald-600"
              href={zoneRoutes.reports(firstZoneId)}
            />
            <ActionTile
              icon={<IconMapper name="Map" size={18} />}
              title="Zone Map"
              description="Visual overview"
              color="bg-purple-600"
              href={zoneRoutes.map(firstZoneId)}
            />
          </div>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                placeholder="Search zones by name or code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="understaffed">Understaffed</option>
                <option value="inactive">Inactive</option>
              </select>
              <div className="flex items-center justify-end">
                <Button
                  onClick={openCreate}
                  className="dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 w-full sm:w-auto"
                >
                  Add New Zone
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Zone Overview</h3>
              <Button
                size="sm"
                variant="outline"
                className="dark:border-gray-600 dark:text-gray-300"
                onClick={handleRecalculateAll}
                disabled={isRecalculatingAll}
              >
                <IconMapper name="RefreshCw" size={14} className={`mr-1 ${isRecalculatingAll ? 'animate-spin' : ''}`} />
                {isRecalculatingAll ? 'Recalculating...' : 'Recalculate All'}
              </Button>
            </CardHeader>
            <CardContent>
              {visibleZones.length === 0 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {zones.length === 0 ? 'No zones yet. Add the first one above.' : 'No zones match your filters.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleZones.map((zone) => (
                    <ZoneCard
                      key={zone.id}
                      zone={zone}
                      isRecalculating={recalculatingId === zone.id}
                      onEdit={openEdit}
                      onDelete={handleDelete}
                      onQuickAssign={setQuickAssignZone}
                      onRecalculate={(target) => handleRecalculate(target.id)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <ZoneFormDialog
            open={isFormOpen}
            zone={editingZone}
            commanders={commanders}
            sites={sites}
            onClose={closeForm}
          />

          <QuickAssignDialog
            zone={quickAssignZone}
            guards={guards}
            sites={sites}
            onClose={() => setQuickAssignZone(null)}
          />
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
};

export default Zones;
