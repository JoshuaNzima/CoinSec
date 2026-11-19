import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { downActions } from './downActions';
import { downsModeCopy, downsModeFeatures, downsRoutes, resolveDownsMode } from './downsMeta';
import DownsStatsGrid from './components/DownsStatsGrid';
import AdminDownsSection from './components/AdminDownsSection';
import HRDownsSection from './components/HRDownsSection';
import ControlRoomDownsSection from './components/ControlRoomDownsSection';
import ZoneCommanderDownsSection from './components/ZoneCommanderDownsSection';
import type { Down, DownsPageProps, Paginator } from './types';
import type { PageProps } from '@/types';

type Props = PageProps & DownsPageProps;

/**
 * The unified Downs page.
 *
 * Four controllers render this in four `mode`s (see `downsMeta.ts` for the
 * matrix and the route set each one calls): Admin's embedded report form, the
 * Control Room's paginated queue, the Zone Commander's zone list, and HR's
 * scoped lifecycle list. The page
 * resolves the mode once, composites the three shared blocks every surface
 * keeps - the header, the KPI row and the active count - and then hands the
 * body to the one section that mode switches on.
 *
 * It holds no per-mode branch of its own and no state: each section owns the
 * dialogs it opens, so nothing about one surface leaks into another.
 *
 * Payload note: Control Room and HR render a Laravel paginator while Admin
 * and Zone Commander render a plain array. The shape is normalised here once.
 */
export default function DownsIndex() {
  const props = usePage<Props>().props;

  const mode = resolveDownsMode(props.mode);
  const features = downsModeFeatures(mode);
  const copy = downsModeCopy(mode);
  const routes = mode === 'hr' ? null : downsRoutes(mode);
  const actions = downActions(mode);

  const downs = props.downs;
  const downsData: Down[] = Array.isArray(downs) ? downs : (downs?.data ?? []);
  const paginator: Paginator<Down> | null = downs && !Array.isArray(downs) ? downs : null;
  const guards = props.guards ?? [];

  const activeCount = downsData.filter((down) => down.status !== 'resolved').length;

  return (
    <AuthenticatedLayout header={copy.shellTitle}>
      <Head title={copy.title} />

      <PageContainer>
        <PageHeader
          title={copy.title}
          description={copy.description}
          actions={
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-800 dark:bg-gray-900">
              <IconMapper name="AlertTriangle" size={16} className="text-red-600 dark:text-red-400" />
              <span className="text-sm text-gray-600 dark:text-gray-300">Active</span>
              <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{activeCount}</span>
            </div>
          }
        />

        <DownsStatsGrid stats={props.stats} downs={downsData} showAbsconding={features.abscondingStat} />

        {features.admin && routes && <AdminDownsSection downs={downsData} routes={routes} actions={actions} />}

        {features.controlRoom && routes && (
          <ControlRoomDownsSection
            downs={downsData}
            paginator={paginator}
            routes={routes}
            actions={actions}
            guards={guards}
          />
        )}

        {features.zoneCommander && routes && (
          <ZoneCommanderDownsSection downs={downsData} routes={routes} actions={actions} guards={guards} />
        )}

        {features.hr && <HRDownsSection downs={downsData} paginator={paginator} actions={actions} />}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
