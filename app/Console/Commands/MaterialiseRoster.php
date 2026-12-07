<?php

namespace App\Console\Commands;

use App\Services\Roster\GuardShiftScheduler;
use App\Services\Roster\RosterEngine;
use Carbon\Carbon;
use Illuminate\Console\Command;

/**
 * Top the roster up from the guards' standing shift patterns.
 *
 * This is the command that removes the weekly chore: rather than an operator
 * retyping a week's shifts, the schedule runs this daily and the roster is
 * always built a month ahead. Because `GuardShiftScheduler::materialise` is
 * idempotent - it skips a (guard, date, site, start time) that already exists -
 * re-running it costs nothing and repairs a gap left by a changed pattern.
 *
 * It also prints the three lists an operator can act on, because a report that
 * only says "created 0" hides the reason: guards with no pattern never appear on
 * a roster at all, and that is the figure worth watching.
 */
class MaterialiseRoster extends Command
{
    /** The rolling horizon the scheduled run tops the roster up to. */
    public const DEFAULT_HORIZON_DAYS = 30;

    protected $signature = 'roster:materialise
        {--from= : First date to build (default: today)}
        {--to= : Last date to build (default: 30 days after --from)}
        {--zone= : Limit the run to one zone id}
        {--dry-run : Count what would happen without writing anything}';

    protected $description = "Materialise guard shifts from each guard's standing shift pattern";

    public function handle(GuardShiftScheduler $scheduler): int
    {
        if (RosterEngine::isPlanner()) {
            $this->warn('Skipped: the Roster Planner now builds the roster. Run roster:generate, or roster:cutover --rollback to go back.');

            return self::SUCCESS;
        }

        $from = (string) ($this->option('from') ?: Carbon::today()->toDateString());
        $to = (string) ($this->option('to') ?: Carbon::parse($from)->addDays(self::DEFAULT_HORIZON_DAYS)->toDateString());
        $zoneId = $this->option('zone') !== null ? (int) $this->option('zone') : null;
        $dryRun = (bool) $this->option('dry-run');

        $report = $scheduler->materialise(
            from: $from,
            to: $to,
            userId: null,
            zoneId: $zoneId,
            dryRun: $dryRun,
        );

        $this->info(($dryRun ? '[dry run] ' : '').$report->summary());

        $this->reportGuards('Guards with no shift pattern', $report->patternlessGuards);
        $this->reportGuards('Guards whose pattern has no shift template', $report->timelessPatternGuards);
        $this->reportGuards('Guards with no site on at least one day', $report->unassignedGuards);

        return self::SUCCESS;
    }

    /**
     * Print one of the report's guard lists, or nothing when it is empty.
     *
     * @param  array<int, array{id:int,name:string}>  $guards
     */
    private function reportGuards(string $heading, array $guards): void
    {
        if ($guards === []) {
            return;
        }

        $this->newLine();
        $this->warn(sprintf('%s (%d):', $heading, count($guards)));

        foreach ($guards as $guard) {
            $this->line(sprintf('  #%d %s', $guard['id'], $guard['name']));
        }
    }
}
