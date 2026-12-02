<?php

namespace App\Console\Commands;

use App\Services\Roster\SupervisionBinding;
use Illuminate\Console\Command;

class ReportSupervisionBinding extends Command
{
    protected $signature = 'roster:binding-report {--fix : Fill the gaps that are safe to fill (never overwrites a conflict)}';

    protected $description = 'Report where a guard\'s supervisor links disagree (leader chain, supervisor account, site and client).';

    public function handle(SupervisionBinding $binding): int
    {
        $issues = $binding->report();

        if ($issues === []) {
            $this->info('Supervision is consistent.');

            return self::SUCCESS;
        }

        $byType = [];
        foreach ($issues as $issue) {
            $byType[$issue['type']] = ($byType[$issue['type']] ?? 0) + 1;
        }
        ksort($byType);

        $this->table(['Issue', 'Count'], array_map(fn ($type, $count) => [$type, $count], array_keys($byType), $byType));

        foreach ($issues as $issue) {
            $this->line(sprintf(
                '[%s%s] %s: %s',
                $issue['severity'],
                $issue['fixable'] ? ', fixable' : '',
                $issue['guard_name'] ?? $issue['client_name'] ?? '-',
                $issue['detail'],
            ));
        }

        if ($this->option('fix')) {
            $result = $binding->repair();
            $this->info(sprintf('%d gap(s) filled, %d need a decision.', $result['fixed'], $result['remaining']));
        } else {
            $this->comment('Run again with --fix to fill the gaps marked fixable.');
        }

        return self::SUCCESS;
    }
}
