<?php

namespace App\Support\Finance;

use App\Models\Setting;
use Illuminate\Support\Str;

final class PayrollGroups
{
    public const PROMOTION_ROLES = [
        'sergeant' => 'Sergeant',
        'supervisor' => 'Supervisor',
        'zone_commander' => 'Zone Commander',
    ];

    public const TROOPERS = 'troopers';

    public const DOG_HANDLERS = 'dog_handlers';

    public const SUPERVISORY = 'sergeants_supervisors';

    public const DRIVERS = 'drivers';

    public const SITE_OPERATIONS = 'site_operations';

    public const OTHER = 'other';

    /**
     * @return array<string, string>
     */
    public static function defaultOptions(): array
    {
        return [
            self::TROOPERS => 'Troopers (day and night)',
            self::DOG_HANDLERS => 'Dog Handlers',
            self::SUPERVISORY => 'Sergeants and Supervisors',
            self::DRIVERS => 'Drivers, Commanders and Security Officers',
            self::SITE_OPERATIONS => 'Site Operations (FCP, branches, response, hotel and farms)',
            self::OTHER => 'Other Staff',
        ];
    }

    /**
     * @return array<string, array{label: string, base_salary: float, is_position: bool, hierarchy: string|null, level: int|null, access_role: string|null, off_days_per_week: int|null}>
     */
    public static function definitions(): array
    {
        $stored = Setting::getValue('finance.payroll.groups');
        if (! is_array($stored)) {
            $stored = [];
            foreach (static::defaultOptions() as $key => $label) {
                $stored[$key] = [
                    'label' => $label,
                    'base_salary' => 0.0,
                    'is_position' => false,
                    'off_days_per_week' => null,
                ];
            }
        }

        $definitions = [];
        foreach ($stored as $key => $definition) {
            if (! is_string($key) || ! is_array($definition)) {
                continue;
            }

            if (! preg_match('/^[a-z0-9_]+$/', $key)
                || ! is_string($definition['label'] ?? null)
                || ! is_numeric($definition['base_salary'] ?? null)) {
                continue;
            }

            $offDaysPerWeek = $definition['off_days_per_week'] ?? null;
            $offDaysPerWeek = is_numeric($offDaysPerWeek)
                && (float) $offDaysPerWeek === (float) (int) $offDaysPerWeek
                && (int) $offDaysPerWeek >= 0
                && (int) $offDaysPerWeek <= 6
                    ? (int) $offDaysPerWeek
                    : null;

            $definitions[$key] = [
                'label' => $definition['label'],
                'base_salary' => (float) $definition['base_salary'],
                'off_days_per_week' => $offDaysPerWeek,
                'is_position' => (bool) ($definition['is_position'] ?? false),
                'hierarchy' => ($definition['is_position'] ?? false)
                    ? (string) ($definition['hierarchy'] ?? 'General')
                    : null,
                'level' => ($definition['is_position'] ?? false)
                    ? max(1, (int) ($definition['level'] ?? 1))
                    : null,
                'access_role' => in_array($definition['access_role'] ?? null, array_keys(self::PROMOTION_ROLES), true)
                    ? $definition['access_role']
                    : null,
            ];
        }

        return $definitions;
    }

    /**
     * @return array<string, string>
     */
    public static function options(): array
    {
        return array_map(
            static fn (array $definition): string => $definition['label'],
            static::definitions(),
        );
    }

    /**
     * @return array<int, string>
     */
    public static function keys(): array
    {
        return array_keys(self::options());
    }

    /**
     * @return array<string, string>
     */
    public static function positionOptions(): array
    {
        return array_map(
            static fn (array $definition): string => $definition['label'],
            array_filter(self::definitions(), static fn (array $definition): bool => $definition['is_position']),
        );
    }

    /**
     * @return array<int, string>
     */
    public static function positionKeys(): array
    {
        return array_keys(self::positionOptions());
    }

    /**
     * @return array<string, array{label: string, hierarchy: string|null, level: int|null, access_role: string|null}>
     */
    public static function positions(): array
    {
        return array_map(
            static fn (array $definition): array => [
                'label' => $definition['label'],
                'hierarchy' => $definition['hierarchy'],
                'level' => $definition['level'],
                'access_role' => $definition['access_role'],
            ],
            array_filter(self::definitions(), static fn (array $definition): bool => $definition['is_position']),
        );
    }

    public static function label(?string $group): string
    {
        return self::options()[$group]
            ?? (self::defaultOptions()[$group] ?? ($group === 'all' ? 'Legacy combined run' : 'Unassigned'));
    }

    public static function baseSalary(?string $group): float
    {
        return (float) (self::definitions()[$group]['base_salary'] ?? 0);
    }

    public static function movementBetween(?string $from, ?string $to): ?string
    {
        if ($from === $to) {
            return 'unchanged';
        }

        $positions = self::definitions();
        $previous = $from !== null ? ($positions[$from] ?? null) : null;
        $next = $to !== null ? ($positions[$to] ?? null) : null;

        if (! ($previous['is_position'] ?? false)) {
            return ($next['is_position'] ?? false) ? 'assignment' : null;
        }
        if (! ($next['is_position'] ?? false)) {
            return 'removal';
        }
        if ($previous['hierarchy'] !== $next['hierarchy']
            || $previous['level'] === $next['level']) {
            return 'lateral';
        }

        return $next['level'] > $previous['level'] ? 'promotion' : 'demotion';
    }

    public static function keyForLabel(string $label, array $usedKeys): string
    {
        $baseKey = Str::slug($label, '_');
        $baseKey = $baseKey !== '' ? $baseKey : 'payroll_group';
        $key = $baseKey;
        $suffix = 2;

        while (in_array($key, $usedKeys, true)) {
            $key = "{$baseKey}_{$suffix}";
            $suffix++;
        }

        return $key;
    }

    public static function forGuard(?string $employeeRole, ?string $position): string
    {
        if ($employeeRole === 'driver') {
            $preferredGroup = self::DRIVERS;
        } elseif (in_array($position, ['sergeant', 'supervisor'], true)) {
            $preferredGroup = self::SUPERVISORY;
        } else {
            $preferredGroup = self::TROOPERS;
        }

        return self::configuredGroupOrFallback($preferredGroup);
    }

    public static function forUser(bool $isSupervisor): string
    {
        return self::configuredGroupOrFallback($isSupervisor ? self::SUPERVISORY : self::OTHER);
    }

    private static function configuredGroupOrFallback(string $preferredGroup): string
    {
        $keys = self::keys();

        return in_array($preferredGroup, $keys, true)
            ? $preferredGroup
            : ($keys[0] ?? $preferredGroup);
    }
}
