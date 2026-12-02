<?php

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 0 of the shift & scheduling rebuild: make `shifts` able to hold the
 * data the application already writes.
 *
 * Three defects, all on MySQL:
 *
 *  1. `start_time` / `end_time` were created as TIME. The application writes
 *     full datetimes (an 18:00-06:00 night shift ends on the NEXT day), and the
 *     overlap guard in `Guards\Shift` compares them as datetimes. A TIME column
 *     has no date, so an overnight shift cannot be represented and the overlap
 *     check has no way to tell Monday's 06:00 shift from Tuesday's.
 *  2. `status` was an ENUM without 'missed', which the auto-absent job and the
 *     Control Room "mark absent" action both write. Strict MySQL refuses the row.
 *  3. Rows in the wild are a mixture of bare clocks ('06:00:00') and datetimes,
 *     and a few overnight rows end before they start.
 *
 * After this runs every row holds an absolute start and end, and an end that is
 * not after its start has been moved to the next day. The columns keep their
 * names, so no application code has to change for this migration to be safe.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('shifts')) {
            return;
        }

        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            $this->upMysql();

            return;
        }

        // SQLite (local development and the test suite) has no column types to
        // convert, but it carries the same mixed rows, so normalise the values.
        $this->normaliseRows();
    }

    public function down(): void
    {
        // Deliberately irreversible: converting back to TIME would discard the
        // date and so the information this migration exists to keep.
    }

    private function upMysql(): void
    {
        // ALTER TABLE needs a metadata lock on `shifts`. If any other connection has
        // a transaction open on the table (a queue worker, the scheduler, phpMyAdmin,
        // an earlier interrupted migrate), MySQL does not fail - it waits, by default
        // for a year, and this command appears to hang with no output. Give up after
        // 30 seconds with a real error instead.
        DB::statement('SET SESSION lock_wait_timeout = 30');

        $isTime = (bool) preg_match('/^time(\(\d+\))?$/', $this->columnType('start_time'));
        $hasStaging = Schema::hasColumn('shifts', 'start_dt');

        if ($isTime) {
            // Stage the absolute values first: altering the column type would
            // otherwise stamp every existing clock with today's date. Safe to repeat
            // after an interrupted run, which may already have added the columns.
            if (! $hasStaging) {
                DB::statement('ALTER TABLE shifts ADD COLUMN start_dt DATETIME NULL, ADD COLUMN end_dt DATETIME NULL');
            }

            DB::statement(
                'UPDATE shifts SET '
                .'start_dt = TIMESTAMP(`date`, start_time), '
                .'end_dt = CASE WHEN end_time <= start_time '
                .'THEN TIMESTAMP(`date`, end_time) + INTERVAL 1 DAY '
                .'ELSE TIMESTAMP(`date`, end_time) END'
            );

            DB::statement('ALTER TABLE shifts MODIFY start_time DATETIME NOT NULL, MODIFY end_time DATETIME NOT NULL');
            $hasStaging = true;
        }

        // Copy the staged values back and drop the staging columns. Also finishes the
        // job for a run that was interrupted after the type change but before this.
        if ($hasStaging) {
            DB::statement('UPDATE shifts SET start_time = start_dt, end_time = end_dt WHERE start_dt IS NOT NULL AND end_dt IS NOT NULL');
            DB::statement('ALTER TABLE shifts DROP COLUMN start_dt, DROP COLUMN end_dt');
        }

        if (str_starts_with($this->columnType('status'), 'enum')) {
            DB::statement("ALTER TABLE shifts MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'scheduled'");
        }

        // The overlap guard and the attendance jobs both look a guard's shifts up
        // by start time; with real datetimes in the column this index serves them.
        try {
            DB::statement('CREATE INDEX shifts_guard_start_idx ON shifts (guard_id, start_time)');
        } catch (\Throwable) {
            // Already there from an earlier run.
        }
    }

    private function columnType(string $column): string
    {
        $row = DB::selectOne('SHOW COLUMNS FROM shifts WHERE Field = ?', [$column]);

        return strtolower((string) ($row->Type ?? ''));
    }

    private function normaliseRows(): void
    {
        DB::table('shifts')->orderBy('id')->chunkById(500, function ($rows): void {
            foreach ($rows as $row) {
                $day = Carbon::parse((string) $row->date)->toDateString();
                $start = $this->absolute($day, (string) $row->start_time);
                $end = $this->absolute($day, (string) $row->end_time);

                if ($end->lessThanOrEqualTo($start)) {
                    $end->addDay();
                }

                $newStart = $start->format('Y-m-d H:i:s');
                $newEnd = $end->format('Y-m-d H:i:s');

                if ($newStart !== $row->start_time || $newEnd !== $row->end_time) {
                    DB::table('shifts')->where('id', $row->id)->update([
                        'start_time' => $newStart,
                        'end_time' => $newEnd,
                    ]);
                }
            }
        });
    }

    /** A bare clock belongs to the shift's own date; anything else is already absolute. */
    private function absolute(string $day, string $value): Carbon
    {
        $value = trim($value);

        if (preg_match('/^\d{1,2}:\d{2}(:\d{2})?$/', $value)) {
            return Carbon::parse($day.' '.$value);
        }

        return Carbon::parse($value);
    }
};
