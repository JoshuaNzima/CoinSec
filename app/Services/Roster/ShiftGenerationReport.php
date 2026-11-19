<?php

namespace App\Services\Roster;

/**
 * What one roster materialisation run did.
 *
 * Every counter is named for the thing it counted rather than for the branch it
 * came from, so the flash message, the CLI output and the test assertion all
 * read the same. `patternlessGuards` is the list the operator actually acts on:
 * active guards who have no shift pattern, and therefore never appear on a
 * generated roster.
 */
final class ShiftGenerationReport
{
    /**
     * @param  array<int, array{id:int,name:string}>  $patternlessGuards  Active guards with no covering pattern.
     * @param  array<int, array{id:int,name:string}>  $timelessPatternGuards  Guards whose pattern's shift template is gone.
     * @param  array<int, array{id:int,name:string}>  $unassignedGuards  Guards with a pattern but no site on at least one day.
     */
    public function __construct(
        public readonly string $from,
        public readonly string $to,
        public readonly int $guardsConsidered = 0,
        public readonly int $created = 0,
        public readonly int $skippedExisting = 0,
        public readonly int $skippedOffDay = 0,
        public readonly int $skippedNoSite = 0,
        public readonly int $skippedOverlap = 0,
        public readonly int $skippedLocked = 0,
        public readonly array $patternlessGuards = [],
        public readonly array $timelessPatternGuards = [],
        public readonly array $unassignedGuards = [],
    ) {}

    public function totalSkipped(): int
    {
        return $this->skippedExisting
            + $this->skippedOffDay
            + $this->skippedNoSite
            + $this->skippedOverlap
            + $this->skippedLocked;
    }

    /** The one-line summary the flash message and the console command both print. */
    public function summary(): string
    {
        return sprintf(
            'Roster %s to %s: %d created, %d skipped (already rostered %d, off-days %d, no site %d, overlaps %d, locked %d).',
            $this->from,
            $this->to,
            $this->created,
            $this->totalSkipped(),
            $this->skippedExisting,
            $this->skippedOffDay,
            $this->skippedNoSite,
            $this->skippedOverlap,
            $this->skippedLocked,
        );
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'from' => $this->from,
            'to' => $this->to,
            'guards_considered' => $this->guardsConsidered,
            'created' => $this->created,
            'skipped_existing' => $this->skippedExisting,
            'skipped_off_day' => $this->skippedOffDay,
            'skipped_no_site' => $this->skippedNoSite,
            'skipped_overlap' => $this->skippedOverlap,
            'skipped_locked' => $this->skippedLocked,
            'patternless_guards' => $this->patternlessGuards,
            'timeless_pattern_guards' => $this->timelessPatternGuards,
            'unassigned_guards' => $this->unassignedGuards,
            'summary' => $this->summary(),
        ];
    }
}
