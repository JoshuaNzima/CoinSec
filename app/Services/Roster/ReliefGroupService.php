<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Creates and validates relief groups: one reliever covering up to six permanent
 * guards whose weekly off days are all different.
 */
final class ReliefGroupService
{
    private const WEEKDAYS = [1 => 'Monday', 2 => 'Tuesday', 3 => 'Wednesday', 4 => 'Thursday', 5 => 'Friday', 6 => 'Saturday', 7 => 'Sunday'];

    public function maxGuards(): int
    {
        return max(1, (int) config('roster.guards_per_reliever', 6));
    }

    /**
     * Why this group is not valid. An empty list means it is.
     *
     * @param  list<int>  $memberIds
     * @return list<string>
     */
    public function problems(int $relieverId, array $memberIds, int $templateId, ?int $ignoreGroupId = null): array
    {
        $memberIds = array_values(array_unique(array_map('intval', $memberIds)));
        $errors = [];
        $max = $this->maxGuards();

        if ($memberIds === []) {
            $errors[] = 'Add at least one guard for the reliever to cover.';
        }

        if (count($memberIds) > $max) {
            $errors[] = sprintf('A reliever can cover at most %d guards. Put the rest in another group with its own reliever.', $max);
        }

        $names = Guard::query()
            ->whereIn('id', array_merge($memberIds, [$relieverId]))
            ->pluck('name', 'id');

        $reliever = Guard::query()->find($relieverId);
        if ($reliever === null || $reliever->status !== 'active' || $reliever->guard_type !== 'reliever') {
            $errors[] = 'The reliever must be an active guard of type reliever.';
        }

        $otherGroups = ReliefGroup::query()
            ->when($ignoreGroupId !== null, fn ($q) => $q->where('id', '!=', $ignoreGroupId));

        if ((clone $otherGroups)->where('reliever_guard_id', $relieverId)->exists()) {
            $errors[] = sprintf('%s already leads another relief group.', $names[$relieverId] ?? 'This reliever');
        }

        $alreadyRelieved = DB::table('relief_group_members')
            ->whereIn('guard_id', $memberIds)
            ->when($ignoreGroupId !== null, fn ($q) => $q->where('relief_group_id', '!=', $ignoreGroupId))
            ->pluck('guard_id');
        foreach ($alreadyRelieved as $guardId) {
            $errors[] = sprintf('%s is already covered by another reliever.', $names[$guardId] ?? 'Guard '.$guardId);
        }

        $today = Carbon::today()->toDateString();
        $schedules = GuardSchedule::query()
            ->whereIn('guard_id', $memberIds)
            ->covering($today)
            ->orderByDesc('effective_from')
            ->get()
            ->unique('guard_id')
            ->keyBy('guard_id');

        $byWeekday = [];
        foreach ($memberIds as $guardId) {
            $name = $names[$guardId] ?? 'Guard '.$guardId;
            $schedule = $schedules->get($guardId);

            if ($schedule === null) {
                $errors[] = sprintf('%s has no weekly schedule yet.', $name);

                continue;
            }

            if ((int) $schedule->schedule_shift_id !== $templateId) {
                $errors[] = sprintf('%s works a different shift from this group.', $name);
            }

            if ($schedule->off_weekday === null) {
                $errors[] = sprintf('%s has no weekly off day, so there is nothing for the reliever to cover.', $name);

                continue;
            }

            $byWeekday[(int) $schedule->off_weekday][] = $name;
        }

        foreach ($byWeekday as $weekday => $people) {
            if (count($people) > 1) {
                $errors[] = sprintf(
                    '%s are all off on %s. A reliever can only cover one guard a day, so put them in different groups.',
                    implode(', ', $people),
                    self::WEEKDAYS[$weekday],
                );
            }
        }

        return $errors;
    }

    /**
     * Create or update a group. Throws a ValidationException listing every problem.
     *
     * @param  list<int>  $memberIds
     * @param  array{name: string, reliever_guard_id: int, schedule_shift_id: int, zone_id?: int|null, created_by?: int|null}  $data
     */
    public function save(array $data, array $memberIds, ?ReliefGroup $group = null): ReliefGroup
    {
        $problems = $this->problems(
            (int) $data['reliever_guard_id'],
            $memberIds,
            (int) $data['schedule_shift_id'],
            $group?->id,
        );

        if ($problems !== []) {
            throw ValidationException::withMessages(['members' => [implode(' ', $problems)]]);
        }

        return DB::transaction(function () use ($data, $memberIds, $group): ReliefGroup {
            $group ??= new ReliefGroup;
            $group->fill([
                'name' => $data['name'],
                'reliever_guard_id' => $data['reliever_guard_id'],
                'schedule_shift_id' => $data['schedule_shift_id'],
                'zone_id' => $data['zone_id'] ?? null,
                'is_active' => true,
                'created_by' => $data['created_by'] ?? $group->created_by,
            ])->save();

            $group->members()->delete();
            foreach (array_values(array_unique(array_map('intval', $memberIds))) as $guardId) {
                $group->members()->create(['guard_id' => $guardId]);
            }

            return $group->load('members');
        });
    }
}
