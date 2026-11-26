<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\Guards\GuardShiftPattern;
use App\Models\Guards\Shift as GuardShift;
use App\Services\RotaResolver;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Materialises the roster from each guard's standing shift pattern.
 *
 * This is the piece that removes the weekly chore. `RosterController::generateShifts`
 * already knew how to turn a guard's site assignment and rota into shifts, but it
 * had to be handed a week, a start time, an end time and a shift type every time
 * it ran - so somebody had to run it every week. Here the times come from the
 * guard's `GuardShiftPattern`, the days off come from `RotaResolver`, and the
 * whole thing is idempotent, so it can simply be run for a horizon by the
 * scheduler and re-run whenever a pattern changes.
 *
 * The three rules it implements, in order:
 *
 *  1. A guard works every day their pattern covers, **except** the days
 *     `RotaResolver` reports as off (rota template weekday, legacy off-day row,
 *     or their own `default_off_day`), which is what makes reliever and standby
 *     rotation work without hand editing the calendar.
 *  2. The site is the pattern's pinned site, or - for a pattern that does not
 *     pin one - the guard's `guard_assignments` row covering that date.
 *  3. A (guard, date, site, start time) shift that already exists is left alone,
 *     and a shift that is `in_progress` or `completed` is never touched.
 */
final class GuardShiftScheduler
{
    /**
     * The longest horizon one call will generate for.
     *
     * A mistyped date range should not walk ten years of guard-days; a year is
     * more than any roster needs and keeps a bad request bounded.
     */
    public const MAX_HORIZON_DAYS = 366;

    /** The statuses a generated row must never overwrite. */
    private const LOCKED_STATUSES = ['in_progress', 'completed'];

    /** `shifts.source` for a row the scheduler wrote, as opposed to a manual entry. */
    private const SOURCE = 'guard_shift_pattern';

    public function __construct(private readonly RotaResolver $resolver) {}

    /**
     * Build the roster for every active guard whose pattern covers the window.
     *
     * @param  string  $from  Inclusive start date (any parseable date).
     * @param  string  $to  Inclusive end date; swapped with `$from` if reversed.
     * @param  int|null  $userId  Who to record as `assigned_by`.
     * @param  int|null  $zoneId  Limit to one zone's guards.
     * @param  bool  $dryRun  Count what would happen without writing anything.
     */
    public function materialise(
        string $from,
        string $to,
        ?int $userId = null,
        ?int $zoneId = null,
        bool $dryRun = false,
    ): ShiftGenerationReport {
        [$fromDate, $toDate] = $this->normaliseWindow($from, $to);
        $days = $this->daysBetween($fromDate, $toDate);

        $patternsByGuard = $this->loadPatterns($fromDate, $toDate);
        $guards = $this->loadGuards($zoneId);

        $patternGuardIds = $patternsByGuard->keys()->map(fn ($id) => (int) $id)->all();
        $assignmentsByGuard = $this->loadAssignments($patternGuardIds, $fromDate, $toDate);
        $existingByGuardDay = $this->loadExistingShifts($patternGuardIds, $fromDate, $toDate);

        $created = 0;
        $skippedExisting = 0;
        $skippedOffDay = 0;
        $skippedNoSite = 0;
        $skippedOverlap = 0;
        $skippedLocked = 0;
        $patternlessGuards = [];
        $timelessPatternGuards = [];
        $unassignedGuards = [];

        foreach ($guards as $guard) {
            /** @var Collection<int, GuardShiftPattern>|null $patterns */
            $patterns = $patternsByGuard->get($guard->id);

            if (!$patterns || $patterns->isEmpty()) {
                $patternlessGuards[] = ['id' => (int) $guard->id, 'name' => (string) $guard->name];
                continue;
            }

            $guardAssignments = $assignmentsByGuard->get($guard->id, collect());
            $existingRows = $existingByGuardDay[$guard->id] ?? [];

            foreach ($days as $date) {
                $pattern = $patterns->first(fn (GuardShiftPattern $candidate) => $candidate->covers($date));

                if (!$pattern) {
                    continue;
                }

                $template = $pattern->scheduleShift;
                if (!$template) {
                    $timelessPatternGuards[(int) $guard->id] = ['id' => (int) $guard->id, 'name' => (string) $guard->name];
                    continue;
                }

                if (!empty($this->resolver->getDayStatus((int) $guard->id, $date)['is_off'])) {
                    $skippedOffDay++;
                    continue;
                }

                $siteId = $pattern->client_site_id ?? $this->siteForDate($guardAssignments, $date);
                if (!$siteId) {
                    $skippedNoSite++;
                    $unassignedGuards[(int) $guard->id] = ['id' => (int) $guard->id, 'name' => (string) $guard->name];
                    continue;
                }

                [$startAt, $endAt] = $this->shiftWindow($date, (string) $template->start_time, (string) $template->end_time);

                $rows = $existingRows[$date] ?? [];

                if ($this->hasLockedRow($rows)) {
                    $skippedLocked++;
                    continue;
                }

                if ($this->hasSameShift($rows, (int) $siteId, $startAt)) {
                    $skippedExisting++;
                    continue;
                }

                if ($this->hasOverlap($rows, $startAt, $endAt)) {
                    $skippedOverlap++;
                    continue;
                }

                if (!$dryRun && !$this->createShift($guard, (int) $siteId, $pattern, $date, $startAt, $endAt, $userId)) {
                    // The model's own overlap guard refused it; count it as an overlap
                    // rather than letting one row abort the whole run.
                    $skippedOverlap++;
                    continue;
                }

                $created++;

                if (!$dryRun) {
                    // Keep the in-memory index in step so a second pass over the same
                    // guard sees the row we just wrote.
                    $existingRows[$date][] = $this->syntheticRow((int) $siteId, $startAt, $endAt);
                }
            }

            $existingByGuardDay[$guard->id] = $existingRows;
        }

        return new ShiftGenerationReport(
            from: $fromDate,
            to: $toDate,
            guardsConsidered: $guards->count(),
            created: $created,
            skippedExisting: $skippedExisting,
            skippedOffDay: $skippedOffDay,
            skippedNoSite: $skippedNoSite,
            skippedOverlap: $skippedOverlap,
            skippedLocked: $skippedLocked,
            patternlessGuards: $patternlessGuards,
            timelessPatternGuards: array_values($timelessPatternGuards),
            unassignedGuards: array_values($unassignedGuards),
        );
    }

    // -----------------------------------------------------------------
    // Window
    // -----------------------------------------------------------------

    /**
     * Parse, order and bound the requested window.
     *
     * A reversed range is swapped rather than rejected - the operator meant
     * the same span either way - and a span longer than MAX_HORIZON_DAYS is
     * truncated, so a mistyped year cannot walk the whole calendar.
     *
     * @return array{0: string, 1: string}
     */
    private function normaliseWindow(string $from, string $to): array
    {
        $fromDate = Carbon::parse($from)->startOfDay();
        $toDate = Carbon::parse($to)->startOfDay();

        if ($toDate->lessThan($fromDate)) {
            [$fromDate, $toDate] = [$toDate, $fromDate];
        }

        if ($fromDate->diffInDays($toDate) > self::MAX_HORIZON_DAYS) {
            $toDate = $fromDate->copy()->addDays(self::MAX_HORIZON_DAYS);
        }

        return [$fromDate->toDateString(), $toDate->toDateString()];
    }

    /**
     * Every date in the window, inclusive.
     *
     * @return array<int, string>
     */
    private function daysBetween(string $from, string $to): array
    {
        $days = [];
        $cursor = Carbon::parse($from)->startOfDay();
        $last = Carbon::parse($to)->startOfDay();

        while ($cursor->lessThanOrEqualTo($last)) {
            $days[] = $cursor->toDateString();
            $cursor->addDay();
        }

        return $days;
    }

    /**
     * Combine a date with a template's times into a start/end pair.
     *
     * An end time that is not after the start time belongs to the next day -
     * the same overnight rule the manual roster entry uses - so an 18:00-06:00
     * night shift does not end before it begins.
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    private function shiftWindow(string $date, string $startTime, string $endTime): array
    {
        $startAt = Carbon::parse($date . ' ' . $startTime);
        $endAt = Carbon::parse($date . ' ' . $endTime);

        if ($endAt->lessThanOrEqualTo($startAt)) {
            $endAt->addDay();
        }

        return [$startAt, $endAt];
    }

    // -----------------------------------------------------------------
    // Loading
    // -----------------------------------------------------------------

    /**
     * Every pattern that could touch the window, keyed by guard.
     *
     * One query for the whole run: the scheduler then asks each guard's
     * patterns, day by day, which one is in force, in memory.
     *
     * @return Collection<int|string, Collection<int, GuardShiftPattern>>
     */
    private function loadPatterns(string $from, string $to): Collection
    {
        return GuardShiftPattern::query()
            ->with('scheduleShift')
            ->where('is_active', true)
            ->whereDate('effective_from', '<=', $to)
            ->where(function ($query) use ($from) {
                $query->whereNull('effective_to')->orWhereDate('effective_to', '>=', $from);
            })
            ->orderBy('effective_from')
            ->get()
            ->groupBy('guard_id');
    }

    /**
     * The guards a run considers: active, and in one zone when one is given.
     *
     * @return Collection<int, Guard>
     */
    private function loadGuards(?int $zoneId): Collection
    {
        return Guard::query()
            ->where('status', 'active')
            ->where('guard_type', 'permanent')
            ->when($zoneId !== null, fn ($query) => $query->where('zone_id', $zoneId))
            ->orderBy('name')
            ->get(['id', 'name', 'guard_type', 'zone_id']);
    }

    /**
     * Active site assignments covering the window, grouped by guard.
     *
     * @param  array<int, int>  $guardIds
     * @return Collection<int|string, Collection<int, GuardAssignment>>
     */
    private function loadAssignments(array $guardIds, string $from, string $to): Collection
    {
        if ($guardIds === []) {
            return collect();
        }

        return GuardAssignment::query()
            ->whereIn('guard_id', $guardIds)
            ->where('is_active', true)
            ->whereDate('start_date', '<=', $to)
            ->where(function ($query) use ($from) {
                $query->whereNull('end_date')->orWhereDate('end_date', '>=', $from);
            })
            ->orderBy('start_date')
            ->get()
            ->groupBy('guard_id');
    }

    /**
     * Existing shifts in the window, indexed [guard_id][date] => rows.
     *
     * Cancelled shifts are excluded: a cancelled row must not block the
     * scheduler from re-creating the shift it was standing in for.
     *
     * @param  array<int, int>  $guardIds
     * @return array<int, array<string, array<int, array{client_site_id:int,start_time:Carbon,end_time:Carbon,status:string}>>>
     */
    private function loadExistingShifts(array $guardIds, string $from, string $to): array
    {
        if ($guardIds === []) {
            return [];
        }

        $rows = GuardShift::query()
            ->whereIn('guard_id', $guardIds)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->where('status', '!=', 'cancelled')
            ->get(['id', 'guard_id', 'client_site_id', 'date', 'start_time', 'end_time', 'status']);

        $index = [];
        foreach ($rows as $row) {
            $date = Carbon::parse($row->date)->toDateString();
            $index[(int) $row->guard_id][$date][] = [
                'client_site_id' => (int) $row->client_site_id,
                'start_time' => Carbon::parse($row->start_time),
                'end_time' => Carbon::parse($row->end_time),
                'status' => (string) $row->status,
            ];
        }

        return $index;
    }

    /**
     * The site a guard's assignment covers on a date, or null.
     *
     * @param  Collection<int, GuardAssignment>  $assignments
     */
    private function siteForDate(Collection $assignments, string $date): ?int
    {
        foreach ($assignments as $assignment) {
            $start = Carbon::parse($assignment->start_date)->toDateString();
            $end = $assignment->end_date ? Carbon::parse($assignment->end_date)->toDateString() : null;

            if ($date >= $start && ($end === null || $date <= $end)) {
                return (int) $assignment->client_site_id;
            }
        }

        return null;
    }

    // -----------------------------------------------------------------
    // Day-level checks
    // -----------------------------------------------------------------

    /**
     * Is any of the day's rows in a status the scheduler must not disturb?
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function hasLockedRow(array $rows): bool
    {
        foreach ($rows as $row) {
            if (in_array($row['status'] ?? null, self::LOCKED_STATUSES, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Is there already a shift for this site at this start time?
     *
     * This is the idempotency key: running the scheduler twice for the same
     * window must create nothing the second time.
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function hasSameShift(array $rows, int $siteId, Carbon $startAt): bool
    {
        foreach ($rows as $row) {
            if ((int) ($row['client_site_id'] ?? 0) !== $siteId || !isset($row['start_time'])) {
                continue;
            }

            if (Carbon::parse($row['start_time'])->equalTo($startAt)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Would a shift in this window collide with one already on the day?
     *
     * The guard's own model refuses an overlap at save time; checking here as
     * well means the run counts it rather than losing the rest of that guard's
     * schedule to an exception.
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function hasOverlap(array $rows, Carbon $startAt, Carbon $endAt): bool
    {
        foreach ($rows as $row) {
            if (!isset($row['start_time'], $row['end_time'])) {
                continue;
            }

            $rowStart = Carbon::parse($row['start_time']);
            $rowEnd = Carbon::parse($row['end_time']);

            if ($rowStart->lessThan($endAt) && $rowEnd->greaterThan($startAt)) {
                return true;
            }
        }

        return false;
    }

    // -----------------------------------------------------------------
    // Writing
    // -----------------------------------------------------------------

    /**
     * Write one shift, treating the model's overlap guard as a skip.
     *
     * `Shift::boot` throws a ValidationException on an overlapping shift, and
     * a scheduler that let that escape would abandon every later guard-day in
     * the run. A refusal is therefore reported as false and counted as an
     * overlap rather than aborting the materialisation.
     */
    private function createShift(
        Guard $guard,
        int $siteId,
        GuardShiftPattern $pattern,
        string $date,
        Carbon $startAt,
        Carbon $endAt,
        ?int $userId,
    ): bool {
        try {
            GuardShift::create([
                'guard_id' => (int) $guard->id,
                'client_site_id' => $siteId,
                'assigned_by' => $userId,
                'date' => $date,
                'start_time' => $startAt,
                'end_time' => $endAt,
                'shift_type' => $pattern->shift_type ?: 'day',
                'source' => self::SOURCE,
                'instructions' => null,
                'status' => 'scheduled',
                'notes' => null,
            ]);
        } catch (ValidationException) {
            return false;
        }

        return true;
    }

    /**
     * The in-memory stand-in for a row we just wrote.
     *
     * Keeping the index in step means a second pass over the same guard sees
     * the shift the first pass created, so the run stays idempotent within
     * itself and not only across runs.
     *
     * @return array{client_site_id:int,start_time:Carbon,end_time:Carbon,status:string}
     */
    private function syntheticRow(int $siteId, Carbon $startAt, Carbon $endAt): array
    {
        return [
            'client_site_id' => $siteId,
            'start_time' => $startAt,
            'end_time' => $endAt,
            'status' => 'scheduled',
        ];
    }
}
