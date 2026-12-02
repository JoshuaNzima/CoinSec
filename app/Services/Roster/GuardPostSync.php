<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use Carbon\Carbon;

/**
 * Keeps everything that restates a permanent guard's post in step with the
 * roster schedule, which is the one source of truth for it.
 *
 * A guard's site and weekly off day used to be written independently by the
 * guard form, the Assignments screen, the old Shift Setup page and attendance,
 * so they disagreed. Now the schedule decides, and this mirrors it into:
 *   - the guard's active site assignment (client portal, scoping, payroll by site)
 *   - `guards.default_off_day` (HR leave and the screens that still read it)
 *   - the guard's supervisor, filled from the site's client when they have none
 */
final class GuardPostSync
{
    /** Assignment types that mean "this is where the guard is posted". */
    private const POSTING_TYPES = ['permanent', 'primary'];

    public function __construct(private readonly SupervisionBinding $binding) {}

    /** ISO weekday (1 = Monday .. 7 = Sunday) to the legacy 0 = Sunday .. 6 = Saturday. */
    public static function legacyOffDay(?int $isoWeekday): ?int
    {
        return $isoWeekday === null ? null : $isoWeekday % 7;
    }

    /** Legacy 0 = Sunday .. 6 = Saturday to ISO weekday. */
    public static function isoOffDay(?int $legacyDay): ?int
    {
        return $legacyDay === null ? null : ($legacyDay === 0 ? 7 : $legacyDay);
    }

    public function afterPostSet(Guard $guard, int $siteId, ?int $isoOffWeekday, ?int $userId): void
    {
        $this->syncAssignment($guard, $siteId, $userId);

        Guard::query()->whereKey($guard->id)->update(['default_off_day' => self::legacyOffDay($isoOffWeekday)]);

        $this->binding->fillSupervisorFromSite($guard, $siteId);
    }

    /** The guard is off their post: end the posting assignment too, so nothing still says they are there. */
    public function afterPostEnded(int $guardId): void
    {
        $this->activePostings($guardId)->update([
            'end_date' => Carbon::today()->toDateString(),
            'is_active' => false,
        ]);
    }

    /** Exactly one active posting, at this site. Temporary (cover) assignments are left alone. */
    private function syncAssignment(Guard $guard, int $siteId, ?int $userId): void
    {
        $atSite = (clone $this->activePostings((int) $guard->id))->where('client_site_id', $siteId)->exists();

        (clone $this->activePostings((int) $guard->id))->where('client_site_id', '!=', $siteId)->update([
            'end_date' => Carbon::today()->toDateString(),
            'is_active' => false,
        ]);

        if (! $atSite) {
            GuardAssignment::create([
                'guard_id' => $guard->id,
                'client_site_id' => $siteId,
                'assigned_by' => $userId,
                'start_date' => Carbon::today()->toDateString(),
                'end_date' => null,
                'assignment_type' => 'permanent',
                'notes' => 'Set from the roster post',
                'is_active' => true,
            ]);
        }
    }

    private function activePostings(int $guardId)
    {
        return GuardAssignment::query()
            ->where('guard_id', $guardId)
            ->where('is_active', true)
            ->whereNull('end_date')
            ->where(fn ($q) => $q->whereIn('assignment_type', self::POSTING_TYPES)->orWhereNull('assignment_type'));
    }
}
