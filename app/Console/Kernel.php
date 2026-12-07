<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

/**
 * NOT USED. Laravel 11 and 12 never load this class: bootstrap/app.php uses the framework's own
 * console kernel. Anything scheduled here silently never runs - which is how the attendance
 * automation, the nightly roster and the backups went unscheduled. Schedule work in
 * routes/console.php, and commands in app/Console/Commands are discovered automatically.
 *
 * It is kept only as a signpost; it is safe to delete.
 */
class Kernel extends ConsoleKernel
{
    protected function schedule(Schedule $schedule): void
    {
        // Intentionally empty. See routes/console.php.
    }
}
