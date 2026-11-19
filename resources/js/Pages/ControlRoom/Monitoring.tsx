import React, { useState } from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import PageHeader from '@/Components/ui/page-header';
import type { PageProps } from '@/types';
import { useMonitoring } from './Monitoring/useMonitoring';
import MonitoringControls from './Monitoring/components/MonitoringControls';
import MonitoringStatsGrid from './Monitoring/components/MonitoringStatsGrid';
import LiveSiteMapCard from './Monitoring/components/LiveSiteMapCard';
import LiveEventsCard from './Monitoring/components/LiveEventsCard';
import SiteStatusOverview from './Monitoring/components/SiteStatusOverview';
import MonitoringQuickActions from './Monitoring/components/MonitoringQuickActions';
import SiteDetailsDialog from './Monitoring/components/SiteDetailsDialog';
import type {
  MonitoringEvent,
  MonitoringGuard,
  MonitoringMetrics,
  MonitoringSettings,
  MonitoringSite,
  MonitoringSla,
} from './Monitoring/monitoringTypes';

/** The payload `ControlRoom\MonitoringController::index` renders this page with. */
interface MonitoringPageData {
  metrics?: MonitoringMetrics;
  liveStatus?: MonitoringSite[];
  guards?: MonitoringGuard[];
  events?: MonitoringEvent[];
  sla?: MonitoringSla | null;
  activeRange?: string;
  settings?: MonitoringSettings;
}

type MonitoringPageProps = PageProps & MonitoringPageData;

/**
 * Live Monitoring - the Control Room's real-time board.
 *
 * This page is a shell. It reads the controller's first snapshot off the page
 * props, hands them to `useMonitoring` as its starting state, and renders one
 * component per concern: the controls, the KPI grid, the coverage map, the
 * events feed, the site-status list and the quick actions. The polling, the
 * abort handling and the drilldown fetch all live with the code that owns them
 * - `useMonitoring`, `monitoringApi` and `SiteDetailsDialog` - so the only
 * state this file keeps is which site, if any, the drilldown is open on.
 *
 * That is what took the page from 687 lines to a screen you can read in one go,
 * and what removed the emoji tiles, the `any`-typed site record and the two raw
 * named-route calls the old body carried.
 */
export default function Monitoring() {
  const { metrics, liveStatus = [], guards = [], events = [], sla = null, activeRange, settings } =
    usePage<MonitoringPageProps>().props;

  const board = useMonitoring({
    initialMetrics: metrics,
    initialSites: liveStatus,
    initialGuards: guards,
    initialEvents: events,
    initialSla: sla,
    initialRange: activeRange,
  });

  const [siteId, setSiteId] = useState<number | null>(null);

  return (
    <AuthenticatedLayout header="Live Monitoring">
      <Head title="Live Monitoring" />

      <PageContainer>
        <PageHeader
          title="Live Monitoring"
          description="Site coverage, guard positions and the events feeding the control room, refreshed as they happen."
        />

        <MonitoringControls
          range={board.range}
          onRangeChange={board.setRange}
          refreshMs={board.refreshMs}
          onRefreshMsChange={board.setRefreshMs}
          onRefresh={board.refresh}
          lastUpdated={board.lastUpdated}
          error={board.error}
          showError={board.showError}
          onRetry={board.retry}
        />

        <MonitoringStatsGrid metrics={board.metrics} sla={board.sla} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <LiveSiteMapCard
            guards={board.guards}
            sites={board.sites}
            onSiteClick={(site) => setSiteId(site.id)}
            showCountsOverlay={settings?.showCountsOverlay ?? true}
            scaleByRequired={settings?.scaleByRequired ?? true}
          />
          <LiveEventsCard events={board.events} />
        </div>

        <SiteStatusOverview sites={board.sites} onSiteClick={(site) => setSiteId(site.id)} />

        <MonitoringQuickActions />
      </PageContainer>

      <SiteDetailsDialog siteId={siteId} onClose={() => setSiteId(null)} />
    </AuthenticatedLayout>
  );
}
