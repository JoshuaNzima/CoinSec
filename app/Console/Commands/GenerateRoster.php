<?php

namespace App\Console\Commands;

use App\Services\Roster\RosterGenerator;
use Carbon\Carbon;
use Illuminate\Console\Command;

class GenerateRoster extends Command
{
    protected $signature = 'roster:generate
        {--days= : How many days ahead to generate (default: config roster.horizon_days)}
        {--from= : First date (default: today; the past is never changed)}
        {--dry-run : Show what would change without writing anything}';

    protected $description = 'Generate and reconcile the future roster from guard schedules, relief groups and exceptions.';

    public function handle(RosterGenerator $generator): int
    {
        $from = $this->option('from') ? Carbon::parse((string) $this->option('from')) : null;
        $days = $this->option('days') !== null ? max(1, (int) $this->option('days')) : null;
        $to = $days !== null ? ($from ?? Carbon::today())->copy()->addDays($days - 1) : null;

        $report = $generator->generate($from, $to, null, (bool) $this->option('dry-run'));

        $this->info($report->summary());

        foreach ($report->gaps as $gap) {
            $this->warn(sprintf('Uncovered off day: guard %d on %s (%s)', $gap['guard_id'], $gap['date'], $gap['reason']));
        }
        foreach ($report->conflicts as $conflict) {
            $this->warn(sprintf('Conflict: guard %d on %s - %s', $conflict['guard_id'], $conflict['date'], $conflict['reason']));
        }
        foreach ($report->invalid as $message) {
            $this->warn($message);
        }

        return self::SUCCESS;
    }
}
