import React from 'react';
import PushNotificationSettings from '@/Components/Common/PushNotificationSettings';

type SettingsTab = 'appearance' | 'finance' | 'hr' | 'attendance' | 'scanner' | 'system' | 'notifications';

type AttendanceMethods = {
  auto_absent: boolean;
  auto_present: boolean;
  require_site_scan: boolean;
};

type SystemStatus = {
  database_status: string;
  database_size: string;
  cache_size: string;
  storage_free: string;
  memory_usage: string;
  uptime: string;
};

interface AdditionalSettingsTabsProps {
  tab: SettingsTab;
  attendanceMethods: AttendanceMethods;
  setAttendanceMethods: React.Dispatch<React.SetStateAction<AttendanceMethods>>;
  submitAttendanceMethods: (event: React.FormEvent) => void;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  system: SystemStatus;
}

export default function AdditionalSettingsTabs({
  tab,
  attendanceMethods,
  setAttendanceMethods,
  submitAttendanceMethods,
  loading,
  errors,
  system,
}: AdditionalSettingsTabsProps) {
  return (
    <>
      {tab === 'attendance' && (
        <section className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-2">Attendance Methods</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Choose how the system fills attendance from scheduled shifts. Automated records update shift monitoring
              and can be reviewed or corrected from the attendance list.
            </p>
            <form onSubmit={submitAttendanceMethods} className="space-y-4">
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Auto-Absent</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Creates absent records the next morning for active guards with unfinished shifts and no
                      attendance, and marks those shifts missed.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={attendanceMethods.auto_absent}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      setAttendanceMethods((methods) => ({
                        ...methods,
                        auto_absent: enabled,
                        ...(enabled ? { auto_present: false } : {}),
                      }));
                    }}
                    className="rounded border-gray-300 dark:border-gray-700"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Auto-Present</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Assumes guards are present within 10 minutes of shift start, starts shift monitoring, and
                      completes linked standby coverage.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={attendanceMethods.auto_present}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      setAttendanceMethods((methods) => ({
                        ...methods,
                        auto_present: enabled,
                        ...(enabled ? { auto_absent: false } : {}),
                      }));
                    }}
                    className="rounded border-gray-300 dark:border-gray-700"
                  />
                </label>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Choose one mode. Leave both off for fully manual attendance collection.
                </p>
                <label className="flex items-center justify-between gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">Require Site Scan</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Supervisors must scan a site QR code before taking attendance. The site dropdown in check-in modal
                      will be locked until scanned.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={attendanceMethods.require_site_scan}
                    onChange={(event) =>
                      setAttendanceMethods((methods) => ({ ...methods, require_site_scan: event.target.checked }))
                    }
                    className="rounded border-gray-300 dark:border-gray-700"
                  />
                </label>
              </div>
              {errors.attendanceMethods && (
                <div className="text-sm text-red-600 dark:text-red-400">{errors.attendanceMethods}</div>
              )}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading.attendanceMethods}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading.attendanceMethods && (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  )}
                  {loading.attendanceMethods ? 'Saving...' : 'Save Attendance Methods'}
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {tab === 'notifications' && (
        <section className="space-y-6">
          <PushNotificationSettings />
        </section>
      )}

      {tab === 'system' && (
        <section className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">System Status</h2>
          <dl className="space-y-3">
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">Database</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.database_status}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">DB Size</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.database_size}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">Cache Size</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.cache_size}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">Storage Free</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.storage_free}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">Memory Usage</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.memory_usage}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-sm text-gray-600 dark:text-gray-300">Uptime (1m load)</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-gray-100">{system.uptime}</dd>
            </div>
          </dl>
        </section>
      )}
    </>
  );
}
