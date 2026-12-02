<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = [
        'key',
        'value',
        'module',
    ];

    protected $casts = [
        'value' => 'array',
    ];

	public static function getValue(string $key, mixed $default = null): mixed
	{
		$row = static::query()->where('key', $key)->first();
		if (!$row) {
			return $default;
		}
		return $row->value ?? $default;
	}

	public static function setValue(string $key, mixed $value, ?string $module = null): void
	{
		static::query()->updateOrCreate(
			['key' => $key],
			['value' => $value, 'module' => $module]
		);
	}

	/**
	 * Get attendance methods settings merged with config defaults.
	 */
	public static function getAttendanceMethods(): array
	{
		$defaults = [
			'auto_absent' => true,
			'auto_present' => false,
			'require_site_scan' => config('attendance.require_site_scan', false),
		];

		try {
			$row = static::where('key', 'attendance.methods')->first();
			if ($row && is_array($row->value)) {
				return array_merge($defaults, $row->value);
			}
		} catch (\Throwable $e) {
			// Fall through to defaults
		}

		return $defaults;
	}

	public static function getOperationalSettings(): array
	{
		$defaults = [
			'attendance' => [
				'backdate' => [
					'enabled' => (bool) config('attendance.backdate.enabled', true),
					'cutoff' => (string) config('attendance.backdate.cutoff', '06:00'),
				],
				'alerts' => [
					'overdue_checkout_hours' => (int) config('attendance.alerts.overdue_checkout_hours', 12),
				],
			],
			'scanner' => [
				'lock_minutes' => (int) config('scanner.lock_minutes', 120),
				'require_gps' => (bool) config('scanner.require_gps', true),
				'site_radius_meters' => (int) config('scanner.site_radius_meters', 10),
				'checkpoint_radius_meters' => (int) config('scanner.checkpoint_radius_meters', 100),
				'recent_scans_hours' => (int) config('scanner.recent_scans_hours', 24),
				'gps_mismatch_alert_threshold' => (int) config('scanner.gps_mismatch_alert_threshold', 3),
				'gps_mismatch_alert_window_minutes' => (int) config('scanner.gps_mismatch_alert_window_minutes', 10),
				'gps_accuracy_buffer_enabled' => (bool) config('scanner.gps_accuracy_buffer_enabled', true),
				'gps_accuracy_max_meters' => (float) config('scanner.gps_accuracy_max_meters', 100),
				'gps_accuracy_min_multiplier' => (float) config('scanner.gps_accuracy_min_multiplier', 1.0),
			],
		];

		$stored = static::getValue('system.operational', []);

		return array_replace_recursive($defaults, is_array($stored) ? $stored : []);
	}

	/**
	 * Get whether site scan is required for attendance.
	 * Reads from DB setting first, falls back to config.
	 */
	public static function requireSiteScan(): bool
	{
		$methods = static::getAttendanceMethods();
		return (bool) ($methods['require_site_scan'] ?? false);
	}
}
