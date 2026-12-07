<?php

namespace App\Services\Roster;

use App\Models\Setting;

/**
 * Which system builds the roster: the old shift patterns, or the Roster Planner.
 *
 * Exactly one writes at a time. If both did, they would generate overlapping shifts for the
 * same guard and the overlap guard would silently refuse the second set. It stays on `legacy`
 * until `php artisan roster:cutover` has imported the data and checked nobody would lose their
 * roster, so installing the planner changes nothing by itself.
 */
final class RosterEngine
{
    public const LEGACY = 'legacy';

    public const PLANNER = 'planner';

    private const KEY = 'roster.engine';

    public static function current(): string
    {
        try {
            return Setting::getValue(self::KEY, self::LEGACY) === self::PLANNER ? self::PLANNER : self::LEGACY;
        } catch (\Throwable) {
            // No settings table yet (a fresh install mid-migration): the old behaviour.
            return self::LEGACY;
        }
    }

    public static function isPlanner(): bool
    {
        return self::current() === self::PLANNER;
    }

    public static function use(string $engine): void
    {
        Setting::setValue(self::KEY, $engine === self::PLANNER ? self::PLANNER : self::LEGACY, 'roster');
    }
}
