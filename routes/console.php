<?php

use App\Services\Roster\RosterEngine;
use Carbon\Carbon;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Mark overdue invoices daily at midnight
Schedule::command('invoices:mark-overdue')->dailyAt('00:00');
Schedule::command('tasks:mark-overdue')->daily();
Schedule::command('requisitions:expire-pending')->dailyAt('01:00');
// Generate monthly reports on the 1st of each month at 02:00
Schedule::command('requisitions:generate-reports')->monthlyOn(1, '02:00');
// Archive old requisitions on the 1st of each month at 03:00
Schedule::command('requisitions:archive-old')->monthlyOn(1, '03:00');
Schedule::command('paychangu:verify-pending')
    ->hourly()
    ->withoutOverlapping()
    ->when(fn (): bool => (bool) config('services.paychangu.background_verify', true));

// ---------------------------------------------------------------------------
// Everything below used to sit in app/Console/Kernel.php. Laravel 11 and 12 do not read
// that file, so none of it ever ran: no automatic attendance, no nightly roster, no
// backups. Scheduled work belongs here. (requisitions:expire-pending and
// paychangu:verify-pending were also listed there, but are already scheduled above.)
// ---------------------------------------------------------------------------

// Attendance automation. Each mode's command does nothing unless that mode is switched on.
Schedule::command('attendance:auto-checkout')->everyFifteenMinutes()->withoutOverlapping();
Schedule::command('attendance:auto-mark-present')->everyFiveMinutes()->withoutOverlapping();
// The five-minute run only acts in the 10 minutes after a shift starts, so one missed run (a
// deploy, an outage) would skip that whole shift. These hourly runs catch up any shift that started
// in the last 12 hours and still has no attendance. Yesterday's covers a night shift that began
// before midnight. Idempotent: a guard with any attendance is skipped.
Schedule::command('attendance:auto-mark-present --window=720')->hourly()->withoutOverlapping();
Schedule::command('attendance:auto-mark-present --window=720 --date='.Carbon::yesterday()->toDateString())->hourly()->withoutOverlapping();
// Yesterday and the two days before it, so a missed run is caught up rather than left unrecorded.
Schedule::command('attendance:auto-mark-absent')->dailyAt('06:30');

// The roster. Exactly one generator is live: the old shift patterns until `roster:cutover` is run,
// the Roster Planner after. Each skips itself when it is not the active engine, so they can never
// write overlapping shifts.
Schedule::command('roster:materialise')->dailyAt('03:30')->when(fn (): bool => ! RosterEngine::isPlanner());
Schedule::command('roster:generate')->dailyAt('03:30')->when(fn (): bool => RosterEngine::isPlanner());
Schedule::command('zones:recalc-required-guards')->dailyAt('02:30');

// Finance and housekeeping.
// Moves prepaid amounts into recognised revenue for the current month.
Schedule::command('prepayments:migrate')->daily();
Schedule::command('requisitions:notify-pending-funding --hours=12')->dailyAt('09:00');
Schedule::command('contracts:check-expiry')->dailyAt('07:00');

// Backups: files at 02:00, old ones pruned at 03:00, health checked at 08:00.
Schedule::command('backup:run --only-files --disable-notifications')->dailyAt('02:00');
Schedule::command('backup:clean')->dailyAt('03:00');
Schedule::command('backup:monitor')->dailyAt('08:00');
