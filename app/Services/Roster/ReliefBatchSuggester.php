<?php

namespace App\Services\Roster;

use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroupMember;
use Carbon\Carbon;

/**
 * Proposes how to split the guards on one shift into relief groups: batches of
 * at most `guards_per_reliever`, each with a different off day per guard so one
 * reliever can cover them all.
 *
 * It only proposes. The operator can change any batch, and the relief group
 * form re-checks every rule before saving.
 */
final class ReliefBatchSuggester
{
    /**
     * @return list<array{guard_ids: list<int>, weekdays: list<int>}>
     */
    public function suggest(int $templateId): array
    {
        $max = max(1, (int) config('roster.guards_per_reliever', 6));
        $grouped = ReliefGroupMember::query()->pluck('guard_id')->map(fn ($id) => (int) $id)->flip();

        // weekday => list of [guard_id, site_id], kept together by site so a batch
        // favours guards from the same place.
        $buckets = [];

        GuardSchedule::query()
            ->covering(Carbon::today()->toDateString())
            ->where('schedule_shift_id', $templateId)
            ->whereNotNull('off_weekday')
            ->whereHas('guardRelation', fn ($q) => $q->where('status', 'active')->where('guard_type', 'permanent'))
            ->orderByDesc('effective_from')
            ->get()
            ->unique('guard_id')
            ->sortBy([['client_site_id', 'asc'], ['guard_id', 'asc']])
            ->each(function (GuardSchedule $schedule) use (&$buckets, $grouped): void {
                if ($grouped->has((int) $schedule->guard_id)) {
                    return;
                }
                $buckets[(int) $schedule->off_weekday][] = [(int) $schedule->guard_id, (int) $schedule->client_site_id];
            });

        $batches = [];

        while ($buckets !== []) {
            // Take from the fullest weekdays first so no weekday is stranded.
            $weekdays = array_keys($buckets);
            usort($weekdays, fn (int $a, int $b) => [count($buckets[$b]), $a] <=> [count($buckets[$a]), $b]);

            $guardIds = [];
            $used = [];
            $anchorSite = null;

            foreach ($weekdays as $weekday) {
                if (count($guardIds) >= $max) {
                    break;
                }

                $pick = 0;
                foreach ($buckets[$weekday] as $index => [, $siteId]) {
                    if ($anchorSite !== null && $siteId === $anchorSite) {
                        $pick = $index;
                        break;
                    }
                }

                [$guardId, $siteId] = $buckets[$weekday][$pick];
                array_splice($buckets[$weekday], $pick, 1);
                if ($buckets[$weekday] === []) {
                    unset($buckets[$weekday]);
                }

                $anchorSite ??= $siteId;
                $guardIds[] = $guardId;
                $used[] = $weekday;
            }

            sort($used);
            $batches[] = ['guard_ids' => $guardIds, 'weekdays' => $used];
        }

        return $batches;
    }
}
