import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { Card } from '@/Components/ui/card';
import AdminReportForm from './AdminReportForm';
import AdminDownsList from './AdminDownsList';
import GuardDetailsModal from './GuardDetailsModal';
import type { Down } from '../types';
import type { DownsRoutes } from '../downsMeta';
import type { DownActions } from '../downActions';

/**
 * The Admin surface: the two action tiles, the embedded report form and the
 * compact downs list beside it.
 *
 * Admin is the only mode that reports from an inline page region rather than a
 * dialog, because Administrators batch-report - filling the form and reading
 * the list at the same time - where the Control Room and Zone Commander report
 * one down and return to their queue.
 *
 * It owns the guard-details dialog it opens: `selectedGuardId` is state only
 * this surface reads, so keeping it here leaves the page a pure shell.
 */
export default function AdminDownsSection({
  downs,
  routes,
  actions,
}: {
  downs: Down[];
  routes: DownsRoutes;
  actions: DownActions;
}) {
  const [selectedGuardId, setSelectedGuardId] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <a href="#report-form" className="block">
          <Card className="h-full p-4 transition-all hover:shadow-lg">
            <div className="inline-flex rounded-lg bg-red-600 p-2.5 text-white shadow-md">
              <IconMapper name="Plus" size={18} />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">Report Down</h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Log new incident</p>
          </Card>
        </a>

        <button type="button" onClick={() => router.reload()} className="block h-full text-left">
          <Card className="h-full p-4 transition-all hover:shadow-lg">
            <div className="inline-flex rounded-lg bg-emerald-600 p-2.5 text-white shadow-md">
              <IconMapper name="RefreshCw" size={18} />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-gray-900 dark:text-gray-100">Refresh</h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Reload data</p>
          </Card>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card id="report-form" className="p-6 lg:col-span-1">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Report a Down</h2>
          <AdminReportForm routes={routes} />
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Open Downs</h2>
          <AdminDownsList
            downs={downs}
            onEscalate={actions.escalate}
            onResolve={actions.resolve}
            onAbscond={actions.abscond}
            onViewGuard={setSelectedGuardId}
          />
        </Card>
      </div>

      <GuardDetailsModal
        guardId={selectedGuardId}
        routeName={routes.guardJson}
        onClose={() => setSelectedGuardId(null)}
      />
    </>
  );
}
