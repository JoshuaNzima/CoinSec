<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\Shift as GuardShift;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Attendance measured against the roster, not against itself.
 *
 * Every attendance rate in the app used to be `present rows / rows that exist`.
 * A day nobody recorded had no rows, so it vanished from both numbers: skip a day
 * and the stats stayed at 100%, and marking only the guards who turned up the next
 * day made them 100% again. The ledger fixes the denominator. A guard-day is
 * EXPECTED when the roster put the guard on a shift that day (or attendance was
 * recorded for them anyway), minus approved leave. It is then one of:
 *
 *   attended    present or late
 *   half_day    half day
 *   absent      recorded absent
 *   unrecorded  expected, and nobody recorded anything
 *
 * Unrecorded counts against the rate - it is not "unknown", it is the day the
 * stats used to hide. When someone back-fills it, it becomes attended or absent
 * and the rate corrects itself.
 *
 * Only past days and shifts that have already started count, so a night shift
 * that has not begun yet is never "unrecorded".
 */
final class AttendanceLedger
{
    /** Statuses that mean the guard was at work. */
    public const ATTENDED = ['present', 'late'];

    /**
     * One entry per expected guard-day.
     *
     * @param  list<int>|null  $guardIds  Limit to these guards.
     * @param  list<int>|null  $siteIds  Limit to these sites.
     * @param  bool  $activeOnly  With no guard filter, leave out guards who are no longer active.
     * @return list<array{guard_id: int, date: string, site_id: int|null, scheduled: bool, state: string, late: bool}>
     */
    public function entries(Carbon $from, Carbon $to, ?array $guardIds = null, ?array $siteIds = null, bool $activeOnly = false): array
    {
        $today = Carbon::today();
        $now = Carbon::now();

        $start = $from->copy()->startOfDay();
        $end = $to->copy()->startOfDay();
        if ($end->greaterThan($today)) {
            $end = $today->copy();
        }
        if ($start->greaterThan($end)) {
            return [];
        }

        $restrictToActive = $activeOnly && $guardIds === null;

        $shifts = GuardShift::query()
            ->where('status', '!=', 'cancelled')
            ->whereDate('date', '>=', $start->toDateString())
            ->whereDate('date', '<=', $end->toDateString())
            ->when($guardIds !== null, fn ($q) => $q->whereIn('guard_id', $guardIds))
            ->when($siteIds !== null, fn ($q) => $q->whereIn('client_site_id', $siteIds))
            ->when($restrictToActive, fn ($q) => $q->whereIn('guard_id', Guard::query()->where('status', 'active')->select('id')))
            ->get(['guard_id', 'client_site_id', 'date', 'start_time']);

        $days = [];

        foreach ($shifts as $shift) {
            $date = substr((string) $shift->getRawOriginal('date'), 0, 10);

            // A shift that has not started yet cannot be unrecorded.
            if ($date === $today->toDateString() && Carbon::parse((string) $shift->getRawOriginal('start_time'))->greaterThan($now)) {
                continue;
            }

            $key = $shift->guard_id.'|'.$date;
            $days[$key] ??= [
                'guard_id' => (int) $shift->guard_id,
                'date' => $date,
                'site_id' => $shift->client_site_id === null ? null : (int) $shift->client_site_id,
                'scheduled' => true,
                'status' => null,
            ];
        }

        $attendance = DB::table('attendance')
            ->whereDate('date', '>=', $start->toDateString())
            ->whereDate('date', '<=', $end->toDateString())
            ->when($guardIds !== null, fn ($q) => $q->whereIn('guard_id', $guardIds))
            ->when($siteIds !== null, fn ($q) => $q->whereIn('client_site_id', $siteIds))
            ->when($restrictToActive, fn ($q) => $q->whereIn('guard_id', Guard::query()->where('status', 'active')->select('id')))
            ->get(['guard_id', 'client_site_id', 'date', 'status']);

        foreach ($attendance as $row) {
            $date = substr((string) $row->date, 0, 10);
            $key = $row->guard_id.'|'.$date;

            $days[$key] ??= [
                'guard_id' => (int) $row->guard_id,
                'date' => $date,
                'site_id' => $row->client_site_id === null ? null : (int) $row->client_site_id,
                'scheduled' => false,
                'status' => null,
            ];

            // A guard can have several rows in a day (two shifts): the best outcome wins.
            if ($this->priority((string) $row->status) > $this->priority((string) $days[$key]['status'])) {
                $days[$key]['status'] = (string) $row->status;
            }
        }

        // Approved leave removes a guard-day nobody recorded; it does not hide one someone did.
        $leave = (new LeaveCalendar)->days($start, $end, $guardIds ?? array_values(array_unique(array_column($days, 'guard_id'))));

        $entries = [];
        foreach ($days as $day) {
            if ($day['status'] === null && isset($leave[$day['guard_id']][$day['date']])) {
                continue;
            }

            // A row recorded as `leave` is approved leave: not expected, so neither attended nor missing.
            if ($day['status'] === 'leave') {
                continue;
            }

            $entries[] = [
                'guard_id' => $day['guard_id'],
                'date' => $day['date'],
                'site_id' => $day['site_id'],
                'scheduled' => $day['scheduled'],
                'state' => $this->state($day['status']),
                'late' => $day['status'] === 'late',
            ];
        }

        usort($entries, fn (array $a, array $b) => [$a['date'], $a['guard_id']] <=> [$b['date'], $b['guard_id']]);

        return $entries;
    }

    /**
     * Per-guard totals over a range.
     *
     * @param  list<int>  $guardIds
     * @return array<int, array<string, int|float|null>> keyed by guard id; every requested guard is present
     */
    public function forGuards(array $guardIds, Carbon $from, Carbon $to): array
    {
        $guardIds = array_values(array_unique(array_map('intval', $guardIds)));
        $totals = [];
        foreach ($guardIds as $id) {
            $totals[$id] = $this->blank();
        }

        if ($guardIds === []) {
            return $totals;
        }

        foreach ($this->entries($from, $to, $guardIds) as $entry) {
            $this->tally($totals[$entry['guard_id']], $entry);
        }

        return array_map(fn (array $row) => $this->finish($row), $totals);
    }

    /**
     * One day across the active guards, optionally limited to some sites.
     *
     * @param  list<int>|null  $siteIds
     * @return array<string, int|float|null>
     */
    public function forDay(Carbon $date, ?array $siteIds = null): array
    {
        return $this->series($date, $date, $siteIds)[$date->toDateString()];
    }

    /**
     * Each day in a range, for charts. Days with nothing expected are present with a null rate.
     *
     * @param  list<int>|null  $siteIds
     * @return array<string, array<string, int|float|null>> keyed by Y-m-d
     */
    public function series(Carbon $from, Carbon $to, ?array $siteIds = null): array
    {
        $byDate = [];
        for ($day = $from->copy()->startOfDay(); $day->lessThanOrEqualTo($to->copy()->startOfDay()); $day->addDay()) {
            $byDate[$day->toDateString()] = $this->blank();
        }

        foreach ($this->entries($from, $to, null, $siteIds, true) as $entry) {
            if (isset($byDate[$entry['date']])) {
                $this->tally($byDate[$entry['date']], $entry);
            }
        }

        return array_map(fn (array $row) => $this->finish($row), $byDate);
    }

    /**
     * Expected guard-days nobody recorded: the days that used to disappear.
     *
     * @param  list<int>|null  $guardIds
     * @param  list<int>|null  $siteIds
     * @return list<array{guard_id: int, date: string, site_id: int|null}>
     */
    public function gaps(Carbon $from, Carbon $to, ?array $guardIds = null, ?array $siteIds = null): array
    {
        $gaps = [];

        foreach ($this->entries($from, $to, $guardIds, $siteIds, true) as $entry) {
            if ($entry['state'] === 'unrecorded') {
                $gaps[] = ['guard_id' => $entry['guard_id'], 'date' => $entry['date'], 'site_id' => $entry['site_id']];
            }
        }

        return $gaps;
    }

    private function priority(string $status): int
    {
        return match (true) {
            in_array($status, self::ATTENDED, true) => 4,
            $status === 'half_day' => 3,
            $status === 'absent' => 2,
            $status === 'leave' => 1,
            default => 0,
        };
    }

    private function state(?string $status): string
    {
        return match (true) {
            $status === null => 'unrecorded',
            in_array($status, self::ATTENDED, true) => 'attended',
            $status === 'half_day' => 'half_day',
            $status === 'absent' => 'absent',
            default => 'unrecorded',
        };
    }

    /** @return array<string, int|float|null> */
    private function blank(): array
    {
        return ['expected' => 0, 'attended' => 0, 'late' => 0, 'half_day' => 0, 'absent' => 0, 'unrecorded' => 0];
    }

    /**
     * @param  array<string, int|float|null>  $row
     * @param  array<string, mixed>  $entry
     */
    private function tally(array &$row, array $entry): void
    {
        $row['expected']++;
        $row[match ($entry['state']) {
            'attended' => 'attended',
            'half_day' => 'half_day',
            'absent' => 'absent',
            default => 'unrecorded',
        }]++;

        if ($entry['late']) {
            $row['late']++;
        }
    }

    /**
     * @param  array<string, int|float|null>  $row
     * @return array<string, int|float|null>
     */
    private function finish(array $row): array
    {
        $row['rate'] = $row['expected'] > 0 ? round($row['attended'] / $row['expected'] * 100, 1) : null;

        return $row;
    }
}
