import React, { useState, useEffect, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import StatCard from '@/Components/ui/StatCard';
import ActionTile from '@/Components/ui/ActionTile';
import MiniStat from '@/Components/ui/MiniStat';
import OverviewTab from '@/Components/ControlRoom/OverviewTab';
import ZonesTab from '@/Components/ControlRoom/ZonesTab';
import IncidentsTab from '@/Components/ControlRoom/IncidentsTab';
import AnalyticsTab from '@/Components/ControlRoom/AnalyticsTab';
import LiveMonitoring from '@/Components/ControlRoom/LiveMonitoring';
import IncentiveSummary, { IncentiveStats } from '@/Components/IncentiveSummary';
import QrScanDetailModal, { ScanDetail } from '@/Components/ControlRoom/QrScanDetailModal';
import useControlRoomEcho from '@/Hooks/useControlRoomEcho';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { User } from '@/types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

interface DashboardStats {
  overallCoverage: number;
  activeGuards: number;
  totalSites: number;
  activeIncidents: number;
  flaggedGuards: number;
  totalClients: number;
  totalCameras: number;
  todayAttendance: number;
  pendingIncidents: number;
  resolvedIncidents: number;
  todayScans: number;
}

interface RecentScan {
  id: number;
  supervisor_name: string;
  site_name: string;
  checkpoint_name: string;
  client_name: string;
  scanned_at: string;
  location_quality: string;
  location_verified: boolean;
}

interface RecentIncident {
  id: number;
  title: string;
  type: string;
  status: string;
  severity: string;
  guard_name: string;
  site_name: string;
  client_name: string;
  created_at: string;
  escalation_level: number;
}

interface ActiveAlerts {
  high_priority: number;
  medium_priority: number;
  low_priority: number;
  attendance_alerts: number;
  camera_alerts: number;
}

interface CoverageDataPoint {
  date: string;
  coverage: number;
}

interface AttendanceDataPoint {
  date: string;
  attendance: number;
}

interface Zone {
  id: number;
  name: string;
  coverage: number;
  guards: number;
  required_guards: number;
  sites: number;
}

interface DashboardProps {
  stats: DashboardStats;
  recentIncidents: RecentIncident[];
  activeAlerts: ActiveAlerts;
  coverageData: CoverageDataPoint[];
  attendanceData: AttendanceDataPoint[];
  zones: Zone[];
  recentScans?: RecentScan[];
  incentiveSummary?: IncentiveStats | null;
  auth?: { user?: User };
}

export default function ControlRoomDashboard({
  stats,
  recentIncidents,
  activeAlerts,
  coverageData,
  attendanceData,
  zones,
  recentScans,
  incentiveSummary,
  auth,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'zones' | 'incidents' | 'analytics'>('overview');
  const [currentTime, setCurrentTime] = useState(new Date());

  // Scan detail modal state
  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);
  const [showScanModal, setShowScanModal] = useState(false);
  const [preloadedScanDetail, setPreloadedScanDetail] = useState<ScanDetail | null>(null);

  // Live QR scan feed — seeded from the server prop and prepended to as
  // real-time scan events arrive via Echo (replaces the previous console.log).
  const [liveRecentScans, setLiveRecentScans] = useState<RecentScan[]>(recentScans || []);

  useEffect(() => {
    setLiveRecentScans((prev) => {
      const ids = new Set(prev.map((s) => s.id));
      const newScans = (recentScans || []).filter((s) => !ids.has(s.id));
      return [...newScans, ...prev].slice(0, 20);
    });
  }, [recentScans]);

  useControlRoomEcho((scanEvent) => {
    const data = scanEvent?.data;
    if (!data) return;
    const newScan: RecentScan = {
      id: data.id,
      supervisor_name: data.supervisor_name ?? 'Unknown',
      site_name: data.site_name ?? 'Unknown',
      checkpoint_name: '',
      client_name: data.client_name ?? '',
      scanned_at: data.scanned_at ?? new Date().toISOString(),
      location_quality: 'unknown',
      location_verified: data.location_verified ?? false,
    };
    setLiveRecentScans((prev) => [newScan, ...prev.filter((s) => s.id !== newScan.id)].slice(0, 20));
  });

  const openScanDetail = (scanId: number) => {
    setSelectedScanId(scanId);
    fetch(safeRoute('control-room.operations-data.qr-scan-detail', scanId))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setPreloadedScanDetail(data))
      .catch(() => {});
    setShowScanModal(true);
  };

  const closeScanModal = () => {
    setShowScanModal(false);
    setSelectedScanId(null);
    setPreloadedScanDetail(null);
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const safeStats = useMemo(
    () => ({
      overallCoverage: stats?.overallCoverage ?? 0,
      activeGuards: stats?.activeGuards ?? 0,
      totalSites: stats?.totalSites ?? 0,
      activeIncidents: stats?.activeIncidents ?? 0,
      flaggedGuards: stats?.flaggedGuards ?? 0,
      totalClients: stats?.totalClients ?? 0,
      totalCameras: stats?.totalCameras ?? 0,
      todayAttendance: stats?.todayAttendance ?? 0,
      pendingIncidents: stats?.pendingIncidents ?? 0,
      resolvedIncidents: stats?.resolvedIncidents ?? 0,
      todayScans: stats?.todayScans ?? 0,
    }),
    [stats],
  );

  const safeActiveAlerts = activeAlerts || {
    high_priority: 0,
    medium_priority: 0,
    low_priority: 0,
    attendance_alerts: 0,
    camera_alerts: 0,
  };

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: 'LayoutGrid' },
    { id: 'zones' as const, label: 'Zones', icon: 'Map' },
    { id: 'incidents' as const, label: 'Incidents', icon: 'AlertTriangle' },
    { id: 'analytics' as const, label: 'Analytics', icon: 'BarChart3' },
  ];

  return (
    <AuthenticatedLayout header="Control Room Dashboard" user={auth?.user}>
      <Head title="Control Room Dashboard" />
      <PageContainer>
        <PageHeader
          title="Control Room"
          description="Live operations monitoring and incident management."
          actions={
            <Button variant="outline" onClick={() => window.location.reload()} className="gap-2">
              <IconMapper name="RefreshCw" size={16} />
              Refresh
            </Button>
          }
        />

        {/* Tab Navigation */}
        <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-gray-700 text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <IconMapper name={tab.icon} size={16} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <OverviewTab
            stats={safeStats}
            recentScans={liveRecentScans}
            incentiveSummary={incentiveSummary}
            safeRoute={safeRoute}
            activeAlerts={safeActiveAlerts}
            openScanDetail={openScanDetail}
          />
        )}

        {activeTab === 'zones' && <ZonesTab zones={zones} />}

        {activeTab === 'incidents' && (
          <IncidentsTab recentIncidents={recentIncidents || []} activeAlerts={safeActiveAlerts} safeRoute={safeRoute} />
        )}

        {activeTab === 'analytics' && <AnalyticsTab coverageData={coverageData} attendanceData={attendanceData} />}

        <QrScanDetailModal
          isOpen={showScanModal}
          scanId={selectedScanId}
          onClose={closeScanModal}
          initialData={preloadedScanDetail}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
