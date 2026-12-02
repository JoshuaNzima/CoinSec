<?php

namespace App\Services\Roster;

/** What one roster generation run did (or, for a dry run, would do). */
final class RosterReport
{
    public int $created = 0;

    public int $cancelled = 0;

    public int $unchanged = 0;

    /** Stale shifts left in place because the guard already has attendance that day. */
    public int $kept = 0;

    /** @var list<array<string, mixed>> shifts that could not be created because they overlap another */
    public array $conflicts = [];

    /** @var list<array<string, mixed>> off days nobody was rostered to cover */
    public array $gaps = [];

    /** @var list<string> */
    public array $invalid = [];

    public function __construct(public bool $dryRun = false) {}

    public function summary(): string
    {
        $parts = [
            sprintf('%d created', $this->created),
            sprintf('%d cancelled', $this->cancelled),
            sprintf('%d unchanged', $this->unchanged),
        ];

        if ($this->kept > 0) {
            $parts[] = sprintf('%d kept (attendance already recorded)', $this->kept);
        }
        if ($this->conflicts !== []) {
            $parts[] = sprintf('%d conflicts', count($this->conflicts));
        }
        if ($this->gaps !== []) {
            $parts[] = sprintf('%d uncovered off days', count($this->gaps));
        }
        if ($this->invalid !== []) {
            $parts[] = sprintf('%d invalid', count($this->invalid));
        }

        return ($this->dryRun ? 'Dry run: ' : '').implode(', ', $parts).'.';
    }
}
