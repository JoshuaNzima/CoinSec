import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { formatCurrencyMWK } from '@/Components/format';
import RequisitionViewModal from '@/Components/Requisitions/RequisitionViewModal';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import { getRequesterLabel, type UserReference } from '@/Components/Requisitions/types';

interface Summary {
  total_assets: number;
  in_service_assets: number;
  total_vehicles: number;
  in_service_vehicles: number;
  total_equipment: number;
  in_service_equipment: number;
  assigned_vehicles: number;
  assigned_equipment: number;
  open_handovers: number;
  active_dispatches: number;
  vehicle_status_counts: { active: number; maintenance: number; retired: number };
  equipment_status_counts: { active: number; maintenance: number; retired: number; lost: number };
  equipment_category_counts?: { category: string | null; total: number }[];
  // Last 30 days metrics
  util_hours_30d?: number;
  util_km_30d?: number;
  fuel_liters_30d?: number;
  fuel_cost_30d?: number;
  maint_cost_30d?: number;
  maint_downtime_30d?: number;
}

function Mini({ title, value }: { title: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3">
      <div className="text-xs text-gray-500 dark:text-gray-400">{title}</div>
      <div className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100">{value}</div>
    </div>
  );
}

interface RequisitionLite {
  id: number;
  title: string;
  amount?: number | string | null;
  status: 'pending_admin' | 'needs_revision' | 'pending_disbursement' | 'pending_funding' | 'disbursed';
  requested_by?: UserReference;
  requestedBy?: { id: number; name: string } | null;
  created_at?: string;
  needed_by?: string | null;
  items?: { id: number; description: string; quantity: number | string; amount: number | string; status: string }[];
}

interface Props extends PageProps {
  summary: Summary;
  pendingDisbursement?: RequisitionLite[];
}

export default function AssetManagement({ auth, summary, pendingDisbursement = [] }: Props) {
  const vTotal = summary.total_vehicles || 0;
  const eTotal = summary.total_equipment || 0;
  const vCounts = summary.vehicle_status_counts || { active: 0, maintenance: 0, retired: 0 };
  const eCounts = summary.equipment_status_counts || { active: 0, maintenance: 0, retired: 0, lost: 0 };
  const fundedLineItemCount = pendingDisbursement.reduce((count, requisition) => count + (requisition.items?.length ?? 0), 0);

  const pct = (count: number, total: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const [open, setOpen] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<number | null>(null);

  return (
    <AuthenticatedLayout header="Asset Management" user={auth.user}>
      <Head title="Asset Management" />
      <PageContainer>
        <PageHeader
          title="Asset management"
          description="Monitor fleet, equipment, utilization and financial activity."
        />
        <StatGrid>
          <StatCard
            icon={<IconMapper name="Package" size={20} />}
            title="Assets tracked"
            value={summary.total_assets}
            subtitle={`${summary.total_vehicles} vehicles · ${summary.total_equipment} equipment`}
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="PackageCheck" size={20} />}
            title="In service"
            value={summary.in_service_assets}
            subtitle="Ready for operations"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="Car" size={20} />}
            title="Vehicles in service"
            value={`${summary.in_service_vehicles} / ${summary.total_vehicles}`}
            subtitle="Available fleet"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="Wrench" size={20} />}
            title="Equipment in service"
            value={`${summary.in_service_equipment} / ${summary.total_equipment}`}
            subtitle="Available inventory"
            color="purple"
          />
        </StatGrid>

        <section aria-label="Asset management shortcuts">
          <div className="mb-3">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Operations</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Jump directly to inventory, custody, and fleet activity.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <OperationLink
              href={safeRoute('assets.vehicles.index')}
              icon="Truck"
              title="Vehicles"
              detail={`${summary.in_service_vehicles} in service`}
              count={summary.total_vehicles}
            />
            <OperationLink
              href={safeRoute('assets.equipment.index')}
              icon="Wrench"
              title="Equipment"
              detail={`${summary.in_service_equipment} in service`}
              count={summary.total_equipment}
            />
            <OperationLink
              href={safeRoute('assets.handovers.index')}
              icon="Hand"
              title="Handovers"
              detail={`${summary.assigned_vehicles + summary.assigned_equipment} currently assigned`}
              count={summary.open_handovers}
              highlight={summary.open_handovers > 0}
            />
            <OperationLink
              href={safeRoute('assets.dispatches.index')}
              icon="Navigation"
              title="Dispatches"
              detail="Vehicle movements in progress"
              count={summary.active_dispatches}
              highlight={summary.active_dispatches > 0}
            />
            <OperationLink
              href={safeRoute('assets.fuel.index')}
              icon="Fuel"
              title="Fuel logs"
              detail="Track fleet consumption"
            />
            <OperationLink
              href={safeRoute('assets.maintenance.index')}
              icon="Settings"
              title="Maintenance"
              detail="Track repairs and downtime"
            />
            <OperationLink
              href={safeRoute('assets.utilization.index')}
              icon="Activity"
              title="Utilization"
              detail="Review hours and distances"
            />
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <StatusCard
            title="Vehicle status"
            total={vTotal}
            items={[
              { name: 'Active', count: vCounts.active, color: 'bg-green-500 dark:bg-green-600' },
              { name: 'Maintenance', count: vCounts.maintenance, color: 'bg-yellow-500 dark:bg-yellow-600' },
              { name: 'Retired', count: vCounts.retired, color: 'bg-gray-400 dark:bg-gray-600' },
            ]}
            pct={pct}
          />
          <StatusCard
            title="Equipment status"
            total={eTotal}
            items={[
              { name: 'Active', count: eCounts.active, color: 'bg-green-500 dark:bg-green-600' },
              { name: 'Maintenance', count: eCounts.maintenance, color: 'bg-yellow-500 dark:bg-yellow-600' },
              { name: 'Retired', count: eCounts.retired, color: 'bg-gray-400 dark:bg-gray-600' },
              { name: 'Lost', count: eCounts.lost, color: 'bg-red-500 dark:bg-red-600' },
            ]}
            pct={pct}
          />
        </div>

        {summary.equipment_category_counts && summary.equipment_category_counts.length > 0 && (
          <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-3">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Equipment by category</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Inventory categories are based on the categories currently in use.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {summary.equipment_category_counts.map(({ category, total }) => {
                const label = category?.trim() || 'Uncategorized';
                const content = (
                  <>
                    <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">{label}</span>
                    <span className="rounded-full bg-coin-50 px-2.5 py-1 text-xs font-semibold text-coin-800 dark:bg-coin-900/30 dark:text-coin-200">
                      {total}
                    </span>
                  </>
                );

                return category ? (
                  <Link
                    key={`category-${category}`}
                    href={safeRoute('assets.equipment.index', { category })}
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 hover:border-coin-300 hover:bg-gray-50 dark:border-gray-800 dark:hover:border-coin-700 dark:hover:bg-gray-800"
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    key="uncategorized"
                    className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 dark:border-gray-800"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Last 30 days</h3>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <Mini title="Utilization (hrs)" value={Number(summary.util_hours_30d || 0).toLocaleString()} />
            <Mini title="Utilization (km)" value={Number(summary.util_km_30d || 0).toLocaleString()} />
            <Mini title="Fuel (L)" value={Number(summary.fuel_liters_30d || 0).toLocaleString()} />
            <Mini title="Fuel Cost" value={formatCurrencyMWK(Number(summary.fuel_cost_30d || 0))} />
            <Mini title="Maint. Cost" value={formatCurrencyMWK(Number(summary.maint_cost_30d || 0))} />
            <Mini title="Downtime (hrs)" value={Number(summary.maint_downtime_30d || 0).toLocaleString()} />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Ready for disbursement</h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {fundedLineItemCount} funded line item{fundedLineItemCount === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-3 divide-y divide-gray-200 dark:divide-gray-800">
            {pendingDisbursement.length === 0 && (
              <div className="py-6 text-sm text-gray-500 dark:text-gray-400 text-center">
                No requisitions awaiting disbursement.
              </div>
            )}
            {pendingDisbursement.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedId(r.id);
                  setOpen(true);
                }}
                className="w-full rounded-md px-2 py-3 text-left hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:hover:bg-gray-800/50 dark:focus:ring-offset-gray-950"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{r.title}</div>
                  <div className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    Requested by {getRequesterLabel(r.requested_by, r.requestedBy)}
                  </div>
                  <div className="mt-2 space-y-1">
                    {r.items?.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                        <span className="text-gray-700 dark:text-gray-300">
                          {item.description} · Qty {item.quantity}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {formatCurrencyMWK(item.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
        <RequisitionViewModal open={open} requisitionId={selectedId} onClose={() => setOpen(false)} />
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function OperationLink({
  href,
  icon,
  title,
  detail,
  count,
  highlight = false,
}: {
  href: string;
  icon: string;
  title: string;
  detail: string;
  count?: number;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-coin-300 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-coin-700 dark:hover:bg-gray-800"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="rounded-lg bg-coin-50 p-2 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300">
          <IconMapper name={icon} size={18} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</span>
          <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{detail}</span>
        </span>
      </span>
      {count !== undefined && (
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            highlight
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
              : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
          }`}
        >
          {count}
        </span>
      )}
    </Link>
  );
}

function StatusCard({
  title,
  total,
  items,
  pct,
}: {
  title: string;
  total: number;
  items: { name: string; count: number; color: string }[];
  pct: (c: number, t: number) => number;
}) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        <span className="text-xs text-gray-500 dark:text-gray-400">Total: {total}</span>
      </div>
      <div className="mt-3 h-3 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
        <div className="flex h-full w-full">
          {items.map((it, idx) => (
            <div key={idx} className={`${it.color} h-full`} style={{ width: `${pct(it.count, total)}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {items.map((it, idx) => (
          <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <span className={`inline-block h-2.5 w-2.5 rounded-sm ${it.color}`} />
            <span>{it.name}</span>
            <span className="ml-auto text-gray-500 dark:text-gray-400">
              {it.count} ({pct(it.count, total)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
