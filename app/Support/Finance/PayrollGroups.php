<?php

namespace App\Support\Finance;

use App\Models\Setting;
use Illuminate\Support\Str;

final class PayrollGroups
{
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
     * @return array<string, array{label: string, base_salary: float, is_position: bool}>
     */
    public static function definitions(): array
    {
        $stored = Setting::getValue('finance.payroll.groups');
        if (! is_array($stored)) {
            $stored = [];
            foreach (static::defaultOptions() as $key => $label) {
                $stored[$key] = ['label' => $label, 'base_salary' => 0.0, 'is_position' => false];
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

            $definitions[$key] = [
                'label' => $definition['label'],
                'base_salary' => (float) $definition['base_salary'],
                'is_position' => (bool) ($definition['is_position'] ?? false),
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

    public static function label(?string $group): string
    {
        return self::options()[$group]
            ?? (self::defaultOptions()[$group] ?? ($group === 'all' ? 'Legacy combined run' : 'Unassigned'));
    }

    public static function baseSalary(?string $group): float
    {
        return (float) (self::definitions()[$group]['base_salary'] ?? 0);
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
