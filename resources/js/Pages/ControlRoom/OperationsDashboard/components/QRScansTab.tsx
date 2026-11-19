/**
 * Operations Dashboard — QR Scans tab
 *
 * Live QR scan dashboard with polling, stats cards, recent scans, site
 * breakdown, top scanners, issues, scan type breakdown and weekly trend.
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { format, formatDistanceToNow } from 'date-fns';
import { QrScanData, DashboardTheme } from '../types';
import { scanTypeIconName, scanTypeIconColor, scanTypeLabel, timeAgo, coverageBarColor, DASHBOARD_THEMES } from '../display';
import { routes } from '../routes';

interface QRScansTabProps {
  qrData: QrScanData | null;
  isRefreshing: boolean;
  lastRefresh: Date | null;
  onRefresh: () => Promise<void>;
  dashboardRole: 'operations_manager' | 'operations_officer';
  theme: DashboardTheme;
  onOpenScanDetail: (id: number) => void;
  onOpenCheckpointDetail: (id: number) => void;
}

export const QRScansTab: React.FC<QRScansTabProps> = ({
  qrData,
  isRefreshing,
  lastRefresh,
  onRefresh,
  dashboardRole,
  theme,
  onOpenScanDetail,
  onOpenCheckpointDetail,
}) => {
  const recentScansLimit = DASHBOARD_THEMES[dashboardRole].recentScansLimit;

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* Live indicator + refresh */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span>Live data</span>
          <span className="text-slate-400">
            · Last updated {lastRefresh ? formatDistanceToNow(lastRefresh, { addSuffix: true }) : 'never'}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className={`text-xs ${theme.accentText} ${theme.accentHover}`}
        >
          <IconMapper name="RefreshCw" size={12} className={`mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh Now
        </Button>
      </div>

      {/* QR Scan Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card
          className="p-3 sm:p-4 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 cursor-pointer hover:shadow-lg transition-all"
          onClick={() => {
            const s = qrData?.recentScans?.[0];
            if (s) onOpenScanDetail(s.id);
          }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-emerald-600 rounded-lg">
              <IconMapper name="ScanLine" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {qrData?.totalToday ?? 0}
              </p>
              <p className="text-[10px] sm:text-xs text-emerald-700 dark:text-emerald-300">Total Scans</p>
            </div>
          </div>
        </Card>

        <Card
          className="p-3 sm:p-4 bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800 cursor-pointer hover:shadow-lg transition-all"
          onClick={() => {
            const s = qrData?.recentScans?.find((s) => s.status === 'success');
            if (s) onOpenScanDetail(s.id);
          }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-green-600 rounded-lg">
              <IconMapper name="CheckCircle" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-green-600 dark:text-green-400">
                {qrData?.successful ?? 0}
              </p>
              <p className="text-[10px] sm:text-xs text-green-700 dark:text-green-300">Successful</p>
            </div>
          </div>
        </Card>

        <Card
          className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800 cursor-pointer hover:shadow-lg transition-all"
          onClick={() => {
            const s = qrData?.recentScans?.find((s) => s.status === 'failed');
            if (s) onOpenScanDetail(s.id);
          }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-red-600 rounded-lg">
              <IconMapper name="XCircle" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-red-600 dark:text-red-400">
                {qrData?.failed ?? 0}
              </p>
              <p className="text-[10px] sm:text-xs text-red-700 dark:text-red-300">Failed</p>
            </div>
          </div>
        </Card>

        <Card className="p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-blue-600 rounded-lg">
              <IconMapper name="Building" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-blue-600 dark:text-blue-400">
                {qrData?.bySite?.length ?? 0}
              </p>
              <p className="text-[10px] sm:text-xs text-blue-700 dark:text-blue-300">Sites Active</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Scans */}
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="History" className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400" />
              Recent Scans
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {qrData?.recentScans?.slice(0, recentScansLimit).map((scan) => (
                <div
                  key={scan.id}
                  onClick={() => onOpenScanDetail(scan.id)}
                  className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div
                    className={`p-2 rounded-full ${scan.status === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'}`}
                  >
                    <IconMapper name={scanTypeIconName(scan.type)} size={14} className={scanTypeIconColor(scan.type)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-sm dark:text-gray-100 truncate">{scan.guard_name}</h4>
                      <Badge
                        className={`text-[10px] ${scan.status === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200'}`}
                      >
                        {scan.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {scan.site_name} •{' '}
                      <span className="font-medium text-gray-600 dark:text-gray-300">{scan.checkpoint_name}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                      {scanTypeLabel(scan.type)} · {timeAgo(scan.scanned_at)}
                    </p>
                  </div>
                  <IconMapper name="ChevronRight" size={16} className="text-gray-400 dark:text-gray-500" />
                </div>
              ))}
              {(!qrData?.recentScans || qrData.recentScans.length === 0) && (
                <EmptyState title="No scans yet" description="QR scans will appear here as guards check in." size="sm" />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Scans by Site */}
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="Building" className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
              Scans by Site
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {qrData?.bySite?.slice(0, 8).map((site, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                      <IconMapper name="Building" size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm dark:text-gray-100 truncate">{site.site_name}</p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500">
                        {site.last_scan ? formatDistanceToNow(new Date(site.last_scan), { addSuffix: true }) : 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right ml-2">
                    <p className="font-bold text-sm text-blue-600 dark:text-blue-400">{site.scan_count}</p>
                    <p className="text-[10px] text-gray-400">scans</p>
                  </div>
                </div>
              ))}
              {(!qrData?.bySite || qrData.bySite.length === 0) && (
                <EmptyState title="No site data" description="Site scan data will appear here." size="sm" />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Scanners This Week */}
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="Award" className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400" />
              Top Scanners This Week
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {qrData?.week?.byGuard?.slice(0, 10).map((guard, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        i === 0
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'
                          : i === 1
                            ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            : i === 2
                              ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200'
                              : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {i + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm dark:text-gray-100 truncate">{guard.guard_name}</p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500">{guard.site_name}</p>
                    </div>
                  </div>
                  <div className="text-right ml-2">
                    <p className="font-bold text-sm text-amber-600 dark:text-amber-400">{guard.scan_count}</p>
                    <p className="text-[10px] text-gray-400">scans</p>
                  </div>
                </div>
              ))}
              {(!qrData?.week?.byGuard || qrData.week.byGuard.length === 0) && (
                <EmptyState title="No scanner data" description="Weekly top scanners will appear here." size="sm" />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Issues */}
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="AlertTriangle" className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
              Scan Issues
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                    <IconMapper name="XCircle" size={14} />
                  </div>
                  <span className="text-sm dark:text-gray-100">Failed Scans</span>
                </div>
                <span className="font-bold text-red-600 dark:text-red-400">
                  {qrData?.issues?.failedScans ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                    <IconMapper name="MapPin" size={14} />
                  </div>
                  <span className="text-sm dark:text-gray-100">GPS Mismatches</span>
                </div>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {qrData?.issues?.gpsMismatches ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800/30">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                    <IconMapper name="Copy" size={14} />
                  </div>
                  <span className="text-sm dark:text-gray-100">Duplicate Scans</span>
                </div>
                <span className="font-bold text-orange-600 dark:text-orange-400">
                  {qrData?.issues?.duplicateScans ?? 0}
                </span>
              </div>
              {qrData?.issues?.suspiciousActivity?.map((a, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 rounded-lg bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-800/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400">
                      <IconMapper name="Eye" size={14} />
                    </div>
                    <div>
                      <span className="text-sm dark:text-gray-100">{a.guard_name}</span>
                      <p className="text-[10px] text-gray-400">
                        {a.issue} • {a.site_name}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-purple-600 dark:text-purple-400">{a.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Scan Type Breakdown */}
      {qrData?.byType && qrData.byType.length > 0 && (
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="PieChart" className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600 dark:text-purple-400" />
              Scan Type Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {qrData.byType.map((t, i) => (
                <div key={i} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 text-center">
                  <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-gray-100">{t.count}</p>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 capitalize">
                    {scanTypeLabel(t.type)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weekly Trend */}
      {qrData?.week?.dailyTrend && qrData.week.dailyTrend.length > 0 && (
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="TrendingUp" className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-600 dark:text-cyan-400" />
              7-Day Scan Trend
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="flex items-end gap-1 sm:gap-2 h-32">
              {qrData.week.dailyTrend.map((d, i) => {
                const maxCount = Math.max(...qrData.week.dailyTrend.map((x) => x.count), 1);
                const height = Math.max((d.count / maxCount) * 100, 4);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] sm:text-xs text-gray-500 dark:text-gray-400">{d.count}</span>
                    <div className={`w-full ${theme.trendBar} rounded-t-sm`} style={{ height: `${height}%` }} />
                    <span className="text-[8px] sm:text-[10px] text-gray-400">
                      {format(new Date(d.date), 'EEE')}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
