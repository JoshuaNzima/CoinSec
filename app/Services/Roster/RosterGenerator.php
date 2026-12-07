<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\Shift as GuardShift;
use App\Models\RelieverRotation;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use App\Models\Roster\ScheduleException;
use App\Models\Shift as ShiftTemplate;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Turns the weekly schedules, relief groups and exceptions into concrete shifts,
 * and keeps the future roster in step with them.
 *
 * The generator first works out, in memory, every shift that SHOULD exist from
 * today on. It then compares that with the shifts it previously created and
 * makes reality match: missing shifts are created, and shifts that no longer
 * belong (the guard's off day moved, a template's times changed, a schedule
 * ended, a relief group changed) are cancelled. Because it reconciles rather
 * than only appending, an edit takes effect the next time it runs.
 *
 * It only ever touches shifts it created itself (source = 'roster') that are
 * still `scheduled`, have not started, and are today or later. Manual shifts,
 * started or finished shifts, and the past are never modified.
 */
final class RosterGenerator
{
    public const SOURCE = 'roster';

    /** Marks the reliever_rotations rows this generator owns. */
    private const ROTATION_NOTE = 'Roster relief';

    private const SHIFT_TYPES = ['day', 'night', 'morning', 'evening', 'custom'];

    /**
     * @param  list<int>|null  $guardIds  Limit the changes applied to these guards.
     *                                    The plan is always computed for everyone, so
     *                                    a reliever's shifts stay consistent with the
     *                                    guards they cover.
     */
    public function generate(?Carbon $from = null, ?Carbon $to = null, ?array $guardIds = null, bool $dryRun = false): RosterReport
    {
        $today = Carbon::today();
        $start = ($from !== null && $from->greaterThan($today) ? $from->copy() : $today->copy())->startOfDay();
        $end = ($to !== null
            ? $to->copy()
            : $start->copy()->addDays(max(1, (int) config('roster.horizon_days', 30)) - 1))->startOfDay();

        $report = new RosterReport($dryRun);

        if ($end->lessThan($start)) {
            return $report;
        }

        $desired = $this->plan($start, $end, $report);
        $this->apply($desired, $start, $end, $guardIds, $dryRun, $report);

        return $report;
    }

    /**
     * Regenerate after a change to these guards' schedules or groups. Pulls in
     * the rest of any relief group they belong to, since a member's off day
     * decides which day the reliever works and vice versa.
     *
     * @param  list<int>  $guardIds
     */
    public function regenerateFor(array $guardIds, ?Carbon $from = null, ?Carbon $to = null): RosterReport
    {
        $ids = array_map('intval', $guardIds);

        foreach (ReliefGroup::query()->with('members')->get() as $group) {
            $groupIds = $group->members->pluck('guard_id')->map(fn ($id) => (int) $id)->all();
            $groupIds[] = (int) $group->reliever_guard_id;

            if (array_intersect($ids, $groupIds) !== []) {
                $ids = array_merge($ids, $groupIds);
            }
        }

        return $this->generate($from, $to, array_values(array_unique($ids)));
    }

    /**
     * Everything that should exist in the window, keyed by guard|site|start.
     *
     * @return array<string, array<string, mixed>>
     */
    private function plan(Carbon $start, Carbon $end, RosterReport $report): array
    {
        $activeGuards = Guard::query()->where('status', 'active')->pluck('id')->flip()->all();

        $schedules = GuardSchedule::query()
            ->whereDate('effective_from', '<=', $end->toDateString())
            ->where(fn ($q) => $q->whereNull('effective_to')->orWhereDate('effective_to', '>=', $start->toDateString()))
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->get();
        $byGuard = $schedules->groupBy('guard_id');

        $exceptions = ScheduleException::query()
            ->whereDate('date', '>=', $start->toDateString())
            ->whereDate('date', '<=', $end->toDateString())
            ->get();

        $leave = [];
        $extras = [];
        $covers = [];
        foreach ($exceptions as $exception) {
            $date = $exception->date->toDateString();
            $guardId = (int) $exception->guard_id;

            if ($exception->type === ScheduleException::TYPE_LEAVE) {
                $leave[$guardId][$date] = true;
            } elseif ($exception->type === ScheduleException::TYPE_EXTRA) {
                $extras[$date][] = $exception;
            } elseif ($exception->type === ScheduleException::TYPE_COVER) {
                $covers[$date][] = $exception;
            }
        }

        // Approved HR leave (dated off-days, rota exceptions) removes the day just like a
        // leave exception. Without this a guard on leave was still rostered, and then
        // showed up in attendance as a day nobody recorded.
        foreach ((new LeaveCalendar)->days($start, $end) as $leaveGuardId => $leaveDates) {
            foreach ($leaveDates as $leaveDate => $unused) {
                $leave[$leaveGuardId][$leaveDate] = true;
            }
        }

        $templateIds = $schedules->pluck('schedule_shift_id')
            ->merge($exceptions->pluck('schedule_shift_id'))
            ->filter()
            ->unique()
            ->values();
        $templates = ShiftTemplate::query()->whereIn('id', $templateIds)->get()->keyBy('id');

        $groups = ReliefGroup::query()->with('members')->where('is_active', true)->get();

        $desired = [];
        $windows = [];
        $offDay = [];

        for ($day = $start->copy(); $day->lessThanOrEqualTo($end); $day->addDay()) {
            $date = $day->toDateString();
            $isoWeekday = $day->dayOfWeekIso;

            // 1. Each permanent guard's own shift, or their off day.
            foreach ($byGuard as $guardId => $rows) {
                $guardId = (int) $guardId;
                if (! isset($activeGuards[$guardId])) {
                    continue;
                }

                $schedule = $rows->first(fn (GuardSchedule $row) => $this->covers($row, $date));
                if ($schedule === null) {
                    continue;
                }

                if ($schedule->off_weekday !== null && (int) $schedule->off_weekday === $isoWeekday) {
                    $offDay[$guardId][$date] = $schedule;

                    continue;
                }

                if (isset($leave[$guardId][$date])) {
                    continue;
                }

                $this->addDesired(
                    $desired, $windows, $report,
                    $guardId, (int) $schedule->client_site_id, $templates->get($schedule->schedule_shift_id),
                    $date, null,
                );
            }

            // 2. Relievers work the post of whichever member is off today.
            foreach ($groups as $group) {
                $relieverId = (int) $group->reliever_guard_id;
                $membersOff = [];

                foreach ($group->members->pluck('guard_id')->map(fn ($id) => (int) $id)->sort()->values() as $memberId) {
                    if (isset($offDay[$memberId][$date])) {
                        $membersOff[] = $memberId;
                    }
                }

                if ($membersOff === []) {
                    continue;
                }

                $available = isset($activeGuards[$relieverId]) && ! isset($leave[$relieverId][$date]);

                foreach ($membersOff as $index => $memberId) {
                    /** @var GuardSchedule $schedule */
                    $schedule = $offDay[$memberId][$date];

                    if ($available && $index === 0) {
                        $this->addDesired(
                            $desired, $windows, $report,
                            $relieverId, (int) $schedule->client_site_id, $templates->get($schedule->schedule_shift_id),
                            $date, $memberId,
                        );

                        continue;
                    }

                    // Two members off the same day (only one reliever), or the
                    // reliever is away: this off day has no cover.
                    $report->gaps[] = [
                        'date' => $date,
                        'guard_id' => $memberId,
                        'reliever_guard_id' => $relieverId,
                        'client_site_id' => (int) $schedule->client_site_id,
                        'schedule_shift_id' => (int) $schedule->schedule_shift_id,
                        'reason' => $available ? 'clash' : 'reliever_unavailable',
                    ];
                }
            }

            // 3. Dated exceptions: extra shifts and standby cover.
            foreach ($extras[$date] ?? [] as $exception) {
                $this->addException($exception, $desired, $windows, $report, $activeGuards, $templates, null);
            }
            foreach ($covers[$date] ?? [] as $exception) {
                $this->addException($exception, $desired, $windows, $report, $activeGuards, $templates, (int) $exception->covers_guard_id);
            }
        }

        return $desired;
    }

    /**
     * @param  array<string, array<string, mixed>>  $desired
     * @param  array<int, list<array{0: Carbon, 1: Carbon}>>  $windows
     * @param  array<int, int>  $activeGuards
     */
    private function addException(
        ScheduleException $exception,
        array &$desired,
        array &$windows,
        RosterReport $report,
        array $activeGuards,
        $templates,
        ?int $reliefFor,
    ): void {
        $guardId = (int) $exception->guard_id;
        if (! isset($activeGuards[$guardId])) {
            return;
        }

        if ($exception->client_site_id === null || $exception->schedule_shift_id === null) {
            $report->invalid[] = sprintf('%s exception %d has no site or shift.', $exception->type, $exception->id);

            return;
        }

        $this->addDesired(
            $desired, $windows, $report,
            $guardId, (int) $exception->client_site_id, $templates->get($exception->schedule_shift_id),
            $exception->date->toDateString(), $reliefFor,
        );
    }

    /**
     * @param  array<string, array<string, mixed>>  $desired
     * @param  array<int, list<array{0: Carbon, 1: Carbon}>>  $windows
     */
    private function addDesired(
        array &$desired,
        array &$windows,
        RosterReport $report,
        int $guardId,
        int $siteId,
        ?ShiftTemplate $template,
        string $date,
        ?int $reliefFor,
    ): void {
        if ($template === null) {
            $report->invalid[] = sprintf('Guard %d on %s: the shift template no longer exists.', $guardId, $date);

            return;
        }

        [$starts, $ends] = $this->window($template, $date);

        foreach ($windows[$guardId] ?? [] as [$otherStart, $otherEnd]) {
            if ($starts->lessThan($otherEnd) && $ends->greaterThan($otherStart)) {
                $report->conflicts[] = [
                    'guard_id' => $guardId,
                    'date' => $date,
                    'reason' => 'overlaps another shift planned for the same guard',
                ];

                return;
            }
        }

        $type = $starts->toDateString() !== $ends->toDateString() ? 'night' : (string) $template->shift_type;
        if (! in_array($type, self::SHIFT_TYPES, true)) {
            $type = 'custom';
        }

        $desired[$this->key($guardId, $siteId, $starts)] = [
            'guard_id' => $guardId,
            'client_site_id' => $siteId,
            'date' => $date,
            'starts' => $starts,
            'ends' => $ends,
            'shift_type' => $type,
            'relief_for' => $reliefFor,
        ];
        $windows[$guardId][] = [$starts, $ends];
    }

    /**
     * @param  array<string, array<string, mixed>>  $desired
     * @param  list<int>|null  $guardIds
     */
    private function apply(array $desired, Carbon $start, Carbon $end, ?array $guardIds, bool $dryRun, RosterReport $report): void
    {
        $only = $guardIds === null ? null : array_flip(array_map('intval', $guardIds));
        $inScope = fn (int $guardId): bool => $only === null || isset($only[$guardId]);

        $existing = GuardShift::query()
            ->where('source', self::SOURCE)
            ->where('status', 'scheduled')
            ->whereNull('actual_start_time')
            ->whereDate('date', '>=', $start->toDateString())
            ->whereDate('date', '<=', $end->toDateString())
            ->get();

        $existingByKey = [];
        $duplicateIds = [];
        foreach ($existing as $shift) {
            if (! $inScope((int) $shift->guard_id)) {
                continue;
            }

            $key = $this->key((int) $shift->guard_id, (int) $shift->client_site_id, $shift->start_time);

            if (isset($existingByKey[$key])) {
                $duplicateIds[] = $shift->id;

                continue;
            }

            $existingByKey[$key] = $shift;
        }

        // Cancel what no longer belongs - unless the guard already has attendance
        // for that day, in which case someone has acted on it and we leave it.
        $stale = array_diff_key($existingByKey, $desired);
        $attended = $this->attendanceKeys($stale);

        $cancelIds = $duplicateIds;
        foreach ($stale as $shift) {
            if (isset($attended[$shift->guard_id.'|'.$this->dateOf($shift)])) {
                $report->kept++;

                continue;
            }

            $cancelIds[] = $shift->id;
        }

        $report->cancelled = count($cancelIds);

        if (! $dryRun && $cancelIds !== []) {
            // A cancelled relief shift also ends that reliever's rotation for the day.
            $cancelSet = array_flip($cancelIds);
            foreach ($existing as $cancelled) {
                if (isset($cancelSet[$cancelled->id]) && $cancelled->relief_for_guard_id !== null) {
                    RelieverRotation::query()
                        ->where('guard_id', $cancelled->guard_id)
                        ->whereDate('date', $this->dateOf($cancelled))
                        ->where('notes', self::ROTATION_NOTE)
                        ->delete();
                }
            }

            GuardShift::query()->whereIn('id', $cancelIds)->update([
                'status' => 'cancelled',
                'reason_for_cancellation' => 'Roster changed',
            ]);
        }

        // Only relievers get a rotation row; a standby covering a post is not a reliever.
        $relievers = $dryRun ? [] : Guard::query()->where('guard_type', 'reliever')->pluck('id')->flip()->all();

        // Create what is missing. Cancellations ran first, so a replaced shift
        // does not trip the overlap guard against the one it replaces.
        foreach ($desired as $key => $shift) {
            if (! $inScope($shift['guard_id'])) {
                continue;
            }

            if (isset($existingByKey[$key])) {
                $report->unchanged++;

                continue;
            }

            if ($dryRun) {
                $report->created++;

                continue;
            }

            try {
                (new GuardShift)->forceFill([
                    'guard_id' => $shift['guard_id'],
                    'relief_for_guard_id' => $shift['relief_for'],
                    'client_site_id' => $shift['client_site_id'],
                    'assigned_by' => null,
                    'date' => $shift['date'],
                    'start_time' => $shift['starts'],
                    'end_time' => $shift['ends'],
                    'shift_type' => $shift['shift_type'],
                    'source' => self::SOURCE,
                    'status' => 'scheduled',
                ])->save();

                $report->created++;

                if ($shift['relief_for'] !== null && isset($relievers[$shift['guard_id']])) {
                    $this->recordRotation($shift['guard_id'], $shift['client_site_id'], $shift['date']);
                }
            } catch (ValidationException) {
                $report->conflicts[] = [
                    'guard_id' => $shift['guard_id'],
                    'date' => $shift['date'],
                    'reason' => 'overlaps a shift that already exists for this guard',
                ];
            }
        }
    }

    /**
     * Guard-days that already have an attendance record.
     *
     * @param  array<string, GuardShift>  $shifts
     * @return array<string, true>
     */
    private function attendanceKeys(array $shifts): array
    {
        if ($shifts === []) {
            return [];
        }

        $guardIds = array_values(array_unique(array_map(fn (GuardShift $shift) => (int) $shift->guard_id, $shifts)));
        $dates = array_map(fn (GuardShift $shift) => $this->dateOf($shift), $shifts);

        $rows = DB::table('attendance')
            ->whereIn('guard_id', $guardIds)
            ->whereDate('date', '>=', min($dates))
            ->whereDate('date', '<=', max($dates))
            ->get(['guard_id', 'date']);

        $keys = [];
        foreach ($rows as $row) {
            $keys[$row->guard_id.'|'.substr((string) $row->date, 0, 10)] = true;
        }

        return $keys;
    }

    /**
     * The client portal, the guards page and standby coverage read a reliever's day from
     * `reliever_rotations`. Nothing else writes it now, so the roster does, and marks its rows
     * so it never touches one a person entered.
     */
    private function recordRotation(int $guardId, int $siteId, string $date): void
    {
        $rotation = RelieverRotation::query()->where('guard_id', $guardId)->whereDate('date', $date)->first()
            ?? new RelieverRotation(['guard_id' => $guardId, 'date' => $date]);

        $rotation->client_site_id = $siteId;
        $rotation->notes = self::ROTATION_NOTE;
        $rotation->save();
    }

    private function dateOf(GuardShift $shift): string
    {
        return substr((string) $shift->getRawOriginal('date'), 0, 10);
    }

    private function covers(GuardSchedule $schedule, string $date): bool
    {
        return $schedule->effective_from->toDateString() <= $date
            && ($schedule->effective_to === null || $schedule->effective_to->toDateString() >= $date);
    }

    /** @return array{0: Carbon, 1: Carbon} */
    private function window(ShiftTemplate $template, string $date): array
    {
        $starts = Carbon::parse($date.' '.Carbon::parse((string) $template->start_time)->format('H:i:s'));
        $ends = Carbon::parse($date.' '.Carbon::parse((string) $template->end_time)->format('H:i:s'));

        // An end at or before the start belongs to the next morning (overnight shift).
        if ($ends->lessThanOrEqualTo($starts)) {
            $ends->addDay();
        }

        return [$starts, $ends];
    }

    private function key(int $guardId, int $siteId, Carbon $starts): string
    {
        return $guardId.'|'.$siteId.'|'.$starts->format('Y-m-d H:i');
    }
}
