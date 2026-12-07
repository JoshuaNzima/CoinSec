import React from 'react';
import { Link, router } from '@inertiajs/react';
import IconMapper from '@/Components/IconMapper';
import { showConfirm } from '@/Components/ui/dialog-service';


interface SystemTabProps {
  systemStats: {
    database_size: string;
    cache_size: string;
  };
  systemHealth: {
    php_version: string;
    laravel_version: string;
    database: string;
    cache: string;
    storage_free: string;
    memory_usage: string;
    uptime: string;
  };
  databaseInfo: {
    tables: number;
    records: number;
  };
  modules: Array<{
    id: number;
    display_name: string;
    version: string;
    is_active: boolean;
    is_core: boolean;
    icon: string;
  }>;
  isSuperAdmin: boolean;
  isMaintenance?: boolean;
  safeRoute: (name: string) => string | null;
}

function ProgressRing({
  value,
  size = 60,
  strokeWidth = 4,
  color,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        fill="transparent"
        className="text-gray-200 dark:text-gray-700"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="transparent"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-1000 ease-out"
      />
    </svg>
  );
}

export default function SystemTab({
  systemStats,
  systemHealth,
  databaseInfo,
  modules,
  isSuperAdmin,
  isMaintenance,
  safeRoute,
}: SystemTabProps) {
  const isDbOk = systemHealth.database === 'Connected';
  const isCacheOk = systemHealth.cache === 'Working';
  const isHealthy = isDbOk && isCacheOk;
  const healthScore = isHealthy ? 100 : isDbOk || isCacheOk ? 70 : 40;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
        <div className="flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <ProgressRing value={healthScore} size={80} strokeWidth={6} color={isHealthy ? '#10b981' : '#f59e0b'} />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-bold text-gray-900 dark:text-gray-100">{healthScore}%</span>
              </div>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">System Health Score</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isHealthy ? 'All systems operational' : 'Some systems need attention'}
              </p>
            </div>
          </div>

          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'PHP', value: systemHealth.php_version, ok: true },
              { label: 'Laravel', value: systemHealth.laravel_version, ok: true },
              { label: 'Database', value: systemHealth.database, ok: isDbOk },
              { label: 'Cache', value: systemHealth.cache, ok: isCacheOk },
            ].map((item) => (
              <div key={item.label} className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900/50">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${item.ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{item.label}</span>
                </div>
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-1">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <IconMapper name="Database" size={20} className="text-purple-600 dark:text-purple-400" />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-gray-100">Database</h4>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Size</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{systemStats.database_size}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Tables</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{databaseInfo.tables}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Records</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {databaseInfo.records.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
              <IconMapper name="Cpu" size={20} className="text-amber-600 dark:text-amber-400" />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-gray-100">Resources</h4>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Memory Usage</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{systemHealth.memory_usage}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Cache Size</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{systemStats.cache_size}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Storage</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{systemHealth.storage_free}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-cyan-100 dark:bg-cyan-900/30 rounded-lg">
              <IconMapper name="Clock" size={20} className="text-cyan-600 dark:text-cyan-400" />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-gray-100">System</h4>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Uptime</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{systemHealth.uptime}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500 dark:text-gray-400">Maintenance</span>
              <span className={`font-medium ${isMaintenance ? 'text-amber-600' : 'text-emerald-600'}`}>
                {isMaintenance ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              onClick={async () => {
                if (isMaintenance) {
                  if (await showConfirm('Disable maintenance mode?')) {
                    const href = safeRoute('superadmin.maintenance.disable');
                    if (href) router.post(href);
                  }
                } else {
                  const href = safeRoute('superadmin.maintenance.enable');
                  if (href) router.post(href);
                }
              }}
              className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition ${
                isMaintenance
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-amber-600 hover:bg-amber-700 text-white'
              }`}
            >
              {isMaintenance ? 'Disable Maintenance' : 'Enable Maintenance'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100">Module Status</h3>
        </div>
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((module) => (
            <div
              key={module.id}
              className={`p-4 rounded-lg border transition-all ${
                module.is_active
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <IconMapper
                    name={module.icon}
                    size={20}
                    className={module.is_active ? 'text-emerald-600' : 'text-gray-400'}
                  />
                  <div>
                    <p
                      className={`text-sm font-medium ${module.is_active ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500'}`}
                    >
                      {module.display_name}
                    </p>
                    <p className="text-xs text-gray-500">v{module.version}</p>
                  </div>
                </div>
                <div className={`w-2 h-2 rounded-full ${module.is_active ? 'bg-emerald-500' : 'bg-gray-300'}`} />
              </div>
              {module.is_core && <p className="mt-2 text-xs text-red-600 dark:text-red-400">Core Module</p>}
            </div>
          ))}
        </div>
      </div>

      {isSuperAdmin && (
        <div className="rounded-xl border-2 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/20 p-6">
          <div className="flex items-center gap-3 mb-4">
            <IconMapper name="AlertTriangle" size={24} className="text-red-600" />
            <h3 className="text-lg font-bold text-red-900 dark:text-red-200">Danger Zone</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              onClick={async () => {
                if (await showConfirm('Clear all system caches? This may temporarily slow down the application.')) {
                  const href = safeRoute('superadmin.cache.clear');
                  if (href) router.post(href);
                }
              }}
              className="px-4 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
            >
              <IconMapper name="Trash2" size={18} />
              Clear Caches
            </button>
            <Link
              href={safeRoute('superadmin.backup') || '#'}
              className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
            >
              <IconMapper name="HardDrive" size={18} />
              Backup Database
            </Link>
            <Link
              href={safeRoute('superadmin.cache') || '#'}
              className="px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium transition flex items-center justify-center gap-2"
            >
              <IconMapper name="Settings" size={18} />
              Cache Manager
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
