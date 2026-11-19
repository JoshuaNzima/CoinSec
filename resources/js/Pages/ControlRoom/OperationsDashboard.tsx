import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { OperationsDashboardProps, DashboardRole, ActiveTab } from './OperationsDashboard/types';
import { DASHBOARD_THEMES, safeStats } from './OperationsDashboard/display';
import { useQrScansPolling } from './OperationsDashboard/useQrScansPolling';
import { useOperationsDashboardEcho } from './OperationsDashboard/useOperationsDashboardEcho';
import { OverviewTab } from './OperationsDashboard/components/OverviewTab';
import { SitesTab } from './OperationsDashboard/components/SitesTab';
import { DeploymentsTab } from './OperationsDashboard/components/DeploymentsTab';
import { PersonnelTab } from './OperationsDashboard/components/PersonnelTab';
import { QRScansTab } from './OperationsDashboard/components/QRScansTab';
import { DashboardHero } from './OperationsDashboard/components/DashboardHero';
import QrScanDetailModal from '@/Components/ControlRoom/QrScanDetailModal';
import CheckpointDetailModal from '@/Components/ControlRoom/CheckpointDetailModal';
import IconMapper from '@/Components/IconMapper';

const TABS: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'LayoutGrid' },
  { id: 'sites', label: 'Site Status', icon: 'Building' },
  { id: 'deployments', label: 'Deployments', icon: 'Map' },
  { id: 'personnel', label: 'Personnel', icon: 'Users' },
  { id: 'qr-scans', label: 'QR Scans', icon: 'ScanLine' },
];

export default function OperationsDashboard({
  stats,
  sites,
  clientsWithoutActiveSites,
  reliefStaffing,
  deployments,
  personnel,
  recentIncidents,
  escalatedIncidents = [],
  escalatedDowns = [],
  recentScans,
  qrScans: initialQrData,
  dashboardRole,
  auth,
}: OperationsDashboardProps) {
  const theme = DASHBOARD_THEMES[dashboardRole] ?? DASHBOARD_THEMES.operations_officer;
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const liveRecentScans = useOperationsDashboardEcho(recentScans);

  const {
    data: qrData,
    isRefreshing,
    lastRefresh,
    refresh: fetchQrData,
  } = useQrScansPolling({
    initialData: initialQrData ?? null,
    enabled: activeTab === 'qr-scans',
  });

  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);
  const [selectedCheckpointId, setSelectedCheckpointId] = useState<number | null>(null);
  const [showScanModal, setShowScanModal] = useState(false);
  const [showCheckpointModal, setShowCheckpointModal] = useState(false);

  const openScanDetail = (id: number) => {
    setSelectedScanId(id);
    setShowScanModal(true);
  };
  const openCheckpointDetail = (id: number) => {
    setSelectedCheckpointId(id);
    setShowCheckpointModal(true);
  };
  const closeScanModal = () => {
    setShowScanModal(false);
    setSelectedScanId(null);
  };
  const closeCheckpointModal = () => {
    setShowCheckpointModal(false);
    setSelectedCheckpointId(null);
  };

  const safe = safeStats(stats);

  return (
    <AuthenticatedLayout header={theme.layoutHeader} user={auth?.user}>
      <Head title={theme.headTitle} />
      <PageContainer>
        <PageHeader
          title={theme.heroTitle}
          description={theme.heroSubtitle}
          actions={
            <Button variant="outline" size="sm" onClick={() => fetchQrData(true)} disabled={isRefreshing}>
              <IconMapper name="RefreshCw" size={16} className={isRefreshing ? 'mr-2 animate-spin' : 'mr-2'} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          }
        />
        <DashboardHero
          theme={theme}
          understaffedSites={safe.understaffedSites}
          clientsWithoutActiveSites={safe.clientsWithoutActiveSites}
        />

        {/* Tab Navigation */}
        <div className="flex gap-1.5 sm:gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit flex-wrap">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? `bg-white dark:bg-gray-700 ${theme.accentText} shadow-sm`
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <IconMapper name={tab.icon} size={14} className="sm:w-4 sm:h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        {activeTab === 'overview' && (
          <OverviewTab
            stats={safe}
            sites={sites}
            clientsWithoutActiveSites={clientsWithoutActiveSites}
            reliefStaffing={reliefStaffing}
            recentIncidents={recentIncidents}
            escalatedIncidents={escalatedIncidents}
            escalatedDowns={escalatedDowns}
            recentScans={liveRecentScans}
            dashboardRole={dashboardRole}
            theme={theme}
          />
        )}

        {activeTab === 'sites' && <SitesTab sites={sites} />}

        {activeTab === 'deployments' && <DeploymentsTab deployments={deployments} />}

        {activeTab === 'personnel' && <PersonnelTab personnel={personnel} />}

        {activeTab === 'qr-scans' && (
          <QRScansTab
            qrData={qrData}
            isRefreshing={isRefreshing}
            lastRefresh={lastRefresh}
            onRefresh={() => fetchQrData(true)}
            dashboardRole={dashboardRole}
            theme={theme}
            onOpenScanDetail={openScanDetail}
            onOpenCheckpointDetail={openCheckpointDetail}
          />
        )}

        {/* Shared Modals */}
        <QrScanDetailModal isOpen={showScanModal} scanId={selectedScanId} onClose={closeScanModal} />
        <CheckpointDetailModal
          isOpen={showCheckpointModal}
          checkpointId={selectedCheckpointId}
          onClose={closeCheckpointModal}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
