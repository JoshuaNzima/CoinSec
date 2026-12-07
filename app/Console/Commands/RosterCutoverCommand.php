<?php

namespace App\Console\Commands;

use App\Services\Roster\RosterCutover;
use App\Services\Roster\RosterEngine;
use Illuminate\Console\Command;

class RosterCutoverCommand extends Command
{
    protected $signature = 'roster:cutover
        {--dry-run : Report what would happen without changing anything}
        {--force : Go ahead even if some guards cannot be converted}
        {--yes : Do not ask for confirmation}
        {--rollback : Go back to the old shift patterns}';

    protected $description = 'Hand the roster from the old shift patterns to the Roster Planner (or back).';

    public function handle(RosterCutover $cutover): int
    {
        if ($this->option('rollback')) {
            $result = $cutover->rollBack();

            $this->info(sprintf('Back on the old shift patterns. %d future planner shift(s) cancelled.', $result['cancelled']));
            $this->comment('Run `php artisan roster:materialise` to rebuild the roster from the patterns now.');

            return self::SUCCESS;
        }

        if (RosterEngine::isPlanner() && ! $this->option('dry-run')) {
            $this->info('The Roster Planner already builds the roster. Nothing to do. (Use --rollback to go back.)');

            return self::SUCCESS;
        }

        $dryRun = (bool) $this->option('dry-run');

        if (! $dryRun && ! $this->option('yes') && $this->input->isInteractive()
            && ! $this->confirm('Switch the roster to the Roster Planner? Back up the database first.')) {
            $this->warn('Cancelled. Nothing was changed.');

            return self::SUCCESS;
        }

        $result = $cutover->cutOver($dryRun, (bool) $this->option('force'));

        $import = $result['import'];
        $this->line(sprintf(
            '%d guard schedule(s) %s, %d site requirement(s) seeded (unconfirmed).',
            $import['schedules_created'],
            $dryRun ? 'would be created' : 'created',
            $import['requirements_created'],
        ));

        foreach ($result['not_rostered_before'] as $line) {
            $this->line('  not rostered before, so nothing is lost: '.$line);
        }

        foreach ($result['blockers'] as $blocker) {
            $this->warn('  blocks the switch: '.$blocker);
        }

        if ($result['aborted']) {
            $this->error('Not switched. Fix the items above (or use --force to switch anyway), then run this again.');

            return self::FAILURE;
        }

        $this->line(sprintf('%d future shift(s) from the old generator %s.', $result['legacy_cancelled'], $dryRun ? 'would be cancelled' : 'cancelled'));

        if ($dryRun) {
            $this->comment('Dry run only: nothing was changed.');

            return self::SUCCESS;
        }

        $this->info('Switched. The Roster Planner now builds the roster.');
        if ($result['roster'] !== null) {
            $this->line('Roster: '.$result['roster']->summary());
        }
        $this->comment('Review the Sites tab in the planner: seeded requirements are marked "Please confirm".');

        return self::SUCCESS;
    }
}
