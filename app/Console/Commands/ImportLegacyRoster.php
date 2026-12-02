<?php

namespace App\Console\Commands;

use App\Services\Roster\LegacyRosterImporter;
use Illuminate\Console\Command;

class ImportLegacyRoster extends Command
{
    protected $signature = 'roster:import-legacy {--dry-run : Show what would be created without writing anything}';

    protected $description = 'Convert existing shift patterns into weekly guard schedules and seed per-shift site requirements.';

    public function handle(LegacyRosterImporter $importer): int
    {
        $result = $importer->run((bool) $this->option('dry-run'));

        $this->info(sprintf(
            '%s%d schedules created, %d site requirements seeded (unconfirmed), %d guards skipped.',
            $this->option('dry-run') ? 'Dry run: ' : '',
            $result['schedules_created'],
            $result['requirements_created'],
            count($result['skipped']),
        ));

        foreach ($result['skipped'] as $skipped) {
            $this->warn(sprintf('Skipped %s (#%d): %s', $skipped['name'], $skipped['guard_id'], $skipped['reason']));
        }

        if ($result['bundles_not_converted'] > 0) {
            $this->warn(sprintf(
                '%d relief bundles were not converted. Build the new relief groups in the Roster Planner, which suggests the batches.',
                $result['bundles_not_converted'],
            ));
        }

        return self::SUCCESS;
    }
}
