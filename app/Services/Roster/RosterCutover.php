<?php

namespace App\Services\Roster;

use App\Models\Guards\Shift as GuardShift;
use App\Models\RelieverRotation;
use App\Models\Roster\ReliefGroup;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Hands the roster from the old shift patterns to the Roster Planner, safely.
 *
 * A bare switch could leave guards with no roster at all, so the handover:
 *   1. imports the old patterns into planner schedules (re-runnable, skips anyone already converted),
 *   2. refuses to continue if a guard who is rostered today would lose it (no site, no off day),
 *      unless forced,
 *   3. cancels the old generator's FUTURE shifts that have not started and have no attendance, so they
 *      cannot overlap the new ones (the overlap guard would refuse the new shift and leave a gap),
 *   4. switches the engine and builds the roster.
 *
 * Shifts that have started, have attendance, or were entered by hand are never touched, and neither
 * is the past. `rollBack()` reverses it.
 */
final class RosterCutover
{
    /** What the old generator tags its shifts with (the constant on GuardShiftScheduler is private). */
    private const LEGACY_SOURCE = 'guard_shift_pattern';

    public function __construct(
        private readonly LegacyRosterImporter $importer,
        private readonly RosterGenerator $generator,
    ) {}

    /**
     * @return array{
     *   dry_run: bool, aborted: bool, blockers: list<string>, not_rostered_before: list<string>,
     *   import: array<string, mixed>, legacy_cancelled: int, roster: RosterReport|null
     * }
     */
    public function cutOver(bool $dryRun = false, bool $force = false): array
    {
        // Always preview first, so a refused switch leaves nothing imported behind.
        $import = $this->importer->run(true);

        $blockers = [];
        $notRosteredBefore = [];

        foreach ($import['skipped'] as $skipped) {
            $line = sprintf('%s (#%d): %s', $skipped['name'], $skipped['guard_id'], $skipped['reason']);

            // No pattern means the old generator never rostered them, so nothing is lost by switching.
            if ($skipped['reason'] === 'no shift pattern') {
                $notRosteredBefore[] = $line;
            } else {
                $blockers[] = $line;
            }
        }

        if ($import['bundles_not_converted'] > 0 && ReliefGroup::query()->where('is_active', true)->doesntExist()) {
            $blockers[] = sprintf(
                '%d relief bundle(s) exist but no relief groups have been set up, so every relieved off day would go uncovered. Build the groups in the Roster Planner first.',
                $import['bundles_not_converted'],
            );
        }

        $result = [
            'dry_run' => $dryRun,
            'aborted' => false,
            'blockers' => $blockers,
            'not_rostered_before' => $notRosteredBefore,
            'import' => $import,
            'legacy_cancelled' => 0,
            'roster' => null,
        ];

        if ($blockers !== [] && ! $force) {
            $result['aborted'] = true;

            return $result;
        }

        if ($dryRun) {
            $result['legacy_cancelled'] = $this->cancelFuture(self::LEGACY_SOURCE, true);

            return $result;
        }

        // Going ahead: now import for real.
        $result['import'] = $this->importer->run(false);

        DB::transaction(function () use (&$result): void {
            $result['legacy_cancelled'] = $this->cancelFuture(self::LEGACY_SOURCE, false);
            RosterEngine::use(RosterEngine::PLANNER);
        });

        $result['roster'] = $this->generator->generate();

        return $result;
    }

    /**
     * Go back to the old shift patterns. The planner's future shifts are cancelled so the old
     * generator can rebuild its own; run `roster:materialise` afterwards to do it straight away.
     *
     * @return array{cancelled: int}
     */
    public function rollBack(): array
    {
        $cancelled = 0;

        DB::transaction(function () use (&$cancelled): void {
            RosterEngine::use(RosterEngine::LEGACY);
            $cancelled = $this->cancelFuture(RosterGenerator::SOURCE, false);

            RelieverRotation::query()
                ->where('notes', 'Roster relief')
                ->whereDate('date', '>=', Carbon::today()->toDateString())
                ->delete();
        });

        return ['cancelled' => $cancelled];
    }

    /**
     * Cancel one generator's future shifts that nobody has acted on. Returns how many.
     */
    private function cancelFuture(string $source, bool $dryRun): int
    {
        $today = Carbon::today()->toDateString();

        $shifts = GuardShift::query()
            ->where('source', $source)
            ->where('status', 'scheduled')
            ->whereNull('actual_start_time')
            ->whereDate('date', '>=', $today)
            ->get(['id', 'guard_id', 'date']);

        if ($shifts->isEmpty()) {
            return 0;
        }

        // A guard with attendance that day has been acted on: leave the shift alone.
        $attended = DB::table('attendance')
            ->whereIn('guard_id', $shifts->pluck('guard_id')->unique()->all())
            ->whereDate('date', '>=', $today)
            ->get(['guard_id', 'date'])
            ->mapWithKeys(fn ($row) => [$row->guard_id.'|'.substr((string) $row->date, 0, 10) => true])
            ->all();

        $ids = $shifts
            ->reject(fn ($shift) => isset($attended[$shift->guard_id.'|'.substr((string) $shift->getRawOriginal('date'), 0, 10)]))
            ->pluck('id')
            ->all();

        if (! $dryRun) {
            foreach (array_chunk($ids, 500) as $chunk) {
                GuardShift::query()->whereIn('id', $chunk)->update([
                    'status' => 'cancelled',
                    'reason_for_cancellation' => 'Roster moved between the shift patterns and the Roster Planner',
                ]);
            }
        }

        return count($ids);
    }
}
