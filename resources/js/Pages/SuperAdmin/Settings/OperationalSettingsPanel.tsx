import React from 'react';
import { Button } from '@/Components/ui/button';

export type OperationalSettings = {
  attendance: {
    backdate: {
      enabled: boolean;
      cutoff: string;
    };
    alerts: {
      overdue_checkout_hours: number;
    };
  };
  scanner: {
    lock_minutes: number;
    require_gps: boolean;
    site_radius_meters: number;
    checkpoint_radius_meters: number;
    recent_scans_hours: number;
    gps_mismatch_alert_threshold: number;
    gps_mismatch_alert_window_minutes: number;
    gps_accuracy_buffer_enabled: boolean;
    gps_accuracy_max_meters: number;
    gps_accuracy_min_multiplier: number;
  };
};

type SettingsSection = 'attendance' | 'scanner';

interface OperationalSettingsPanelProps {
  section: SettingsSection;
  settings: OperationalSettings;
  setSettings: React.Dispatch<React.SetStateAction<OperationalSettings>>;
  onSubmit: (event: React.FormEvent) => void;
  processing: boolean;
  error?: string;
}

const inputClassName =
  'mt-1 block w-full rounded-md border-gray-300 bg-white text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  description,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  description?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className={inputClassName}
      />
      {description && (
        <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">{description}</span>
      )}
    </label>
  );
}

function ToggleField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-900">
      <span>
        <span className="block text-sm font-medium text-gray-900 dark:text-gray-100">{label}</span>
        <span className="mt-1 block text-xs text-gray-600 dark:text-gray-400">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 shrink-0 rounded border-gray-300 text-red-600 focus:ring-red-500"
      />
    </label>
  );
}

export default function OperationalSettingsPanel({
  section,
  settings,
  setSettings,
  onSubmit,
  processing,
  error,
}: OperationalSettingsPanelProps) {
  const attendanceSection = section === 'attendance';

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {attendanceSection ? 'Attendance rules' : 'QR scanning and GPS'}
        </h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          {attendanceSection
            ? 'Control backdated check-ins and overdue checkout alerts.'
            : 'Configure scan location checks, lock duration, and GPS alert thresholds.'}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        {attendanceSection ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <ToggleField
              label="Allow backdated attendance"
              description="Allow a supervisor to record attendance for the previous day before the cutoff time."
              checked={settings.attendance.backdate.enabled}
              onChange={(enabled) =>
                setSettings((current) => ({
                  ...current,
                  attendance: {
                    ...current.attendance,
                    backdate: { ...current.attendance.backdate, enabled },
                  },
                }))
              }
            />
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Backdate cutoff
              <input
                type="time"
                value={settings.attendance.backdate.cutoff}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    attendance: {
                      ...current.attendance,
                      backdate: { ...current.attendance.backdate, cutoff: event.target.value },
                    },
                  }))
                }
                className={inputClassName}
              />
              <span className="mt-1 block text-xs font-normal text-gray-500 dark:text-gray-400">
                Local time limit for recording attendance from the previous day.
              </span>
            </label>
            <NumberField
              label="Overdue checkout alert (hours)"
              value={settings.attendance.alerts.overdue_checkout_hours}
              min={1}
              max={72}
              description="Raise an alert when an active attendance record has not been checked out after this many hours."
              onChange={(overdue_checkout_hours) =>
                setSettings((current) => ({
                  ...current,
                  attendance: {
                    ...current.attendance,
                    alerts: { overdue_checkout_hours },
                  },
                }))
              }
            />
          </div>
        ) : (
          <div className="space-y-5">
            <ToggleField
              label="Require GPS for QR scans"
              description="Reject site and checkpoint scans without location data."
              checked={settings.scanner.require_gps}
              onChange={(require_gps) =>
                setSettings((current) => ({ ...current, scanner: { ...current.scanner, require_gps } }))
              }
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <NumberField
                label="Site verification radius (meters)"
                value={settings.scanner.site_radius_meters}
                min={1}
                max={5000}
                onChange={(site_radius_meters) =>
                  setSettings((current) => ({ ...current, scanner: { ...current.scanner, site_radius_meters } }))
                }
              />
              <NumberField
                label="Checkpoint verification radius (meters)"
                value={settings.scanner.checkpoint_radius_meters}
                min={1}
                max={5000}
                onChange={(checkpoint_radius_meters) =>
                  setSettings((current) => ({
                    ...current,
                    scanner: { ...current.scanner, checkpoint_radius_meters },
                  }))
                }
              />
              <NumberField
                label="Scan lock duration (minutes)"
                value={settings.scanner.lock_minutes}
                min={1}
                max={1440}
                onChange={(lock_minutes) =>
                  setSettings((current) => ({ ...current, scanner: { ...current.scanner, lock_minutes } }))
                }
              />
              <NumberField
                label="Recent scan lookback (hours)"
                value={settings.scanner.recent_scans_hours}
                min={1}
                max={168}
                onChange={(recent_scans_hours) =>
                  setSettings((current) => ({ ...current, scanner: { ...current.scanner, recent_scans_hours } }))
                }
              />
              <NumberField
                label="GPS mismatch alert threshold"
                value={settings.scanner.gps_mismatch_alert_threshold}
                min={1}
                max={100}
                description="Number of failed scans before escalating an alert."
                onChange={(gps_mismatch_alert_threshold) =>
                  setSettings((current) => ({
                    ...current,
                    scanner: { ...current.scanner, gps_mismatch_alert_threshold },
                  }))
                }
              />
              <NumberField
                label="GPS mismatch alert window (minutes)"
                value={settings.scanner.gps_mismatch_alert_window_minutes}
                min={1}
                max={1440}
                onChange={(gps_mismatch_alert_window_minutes) =>
                  setSettings((current) => ({
                    ...current,
                    scanner: { ...current.scanner, gps_mismatch_alert_window_minutes },
                  }))
                }
              />
            </div>
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <ToggleField
                label="Account for GPS accuracy"
                description="Add a bounded accuracy buffer to checkpoint verification radius."
                checked={settings.scanner.gps_accuracy_buffer_enabled}
                onChange={(gps_accuracy_buffer_enabled) =>
                  setSettings((current) => ({
                    ...current,
                    scanner: { ...current.scanner, gps_accuracy_buffer_enabled },
                  }))
                }
              />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <NumberField
                  label="Maximum GPS accuracy buffer (meters)"
                  value={settings.scanner.gps_accuracy_max_meters}
                  min={1}
                  max={1000}
                  onChange={(gps_accuracy_max_meters) =>
                    setSettings((current) => ({
                      ...current,
                      scanner: { ...current.scanner, gps_accuracy_max_meters },
                    }))
                  }
                />
                <NumberField
                  label="GPS accuracy multiplier"
                  value={settings.scanner.gps_accuracy_min_multiplier}
                  min={0}
                  max={10}
                  step={0.1}
                  onChange={(gps_accuracy_min_multiplier) =>
                    setSettings((current) => ({
                      ...current,
                      scanner: { ...current.scanner, gps_accuracy_min_multiplier },
                    }))
                  }
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex justify-end border-t border-gray-200 pt-4 dark:border-gray-700">
          <Button type="submit" disabled={processing}>
            {processing ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </form>
    </section>
  );
}
