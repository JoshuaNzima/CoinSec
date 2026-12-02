<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Guards\Guard;
use App\Models\Guards\Shift;
use App\Models\Guards\Attendance;
use App\Models\Setting;
use App\Models\User;
use App\Services\StandbyCoverageService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AutoMarkPresentAttendance extends Command
{
    protected $signature = 'attendance:auto-mark-present {--date= : Target date in Y-m-d format (defaults to today)} {--window=10 : Minutes after shift start to still auto-mark present}';

    protected $description = 'Automatically create present attendance records at shift start (auto-present mode).';

    public function handle(): int
    {
        $methods = Setting::getAttendanceMethods();

        $autoAbsent = filter_var($methods['auto_absent'], FILTER_VALIDATE_BOOLEAN);
        $autoPresent = filter_var($methods['auto_present'], FILTER_VALIDATE_BOOLEAN);
        if ($autoAbsent && $autoPresent) {
            $this->error('Auto-Present and Auto-Absent are both enabled. Select one attendance mode in Super Admin settings.');
            return self::FAILURE;
        }

        if (!$autoPresent) {
            $this->info('Auto-Present is disabled.');
            return self::SUCCESS;
        }

        $dateInput = (string) ($this->option('date') ?? '');
        $windowMinutes = (int) $this->option('window');
        if ($windowMinutes < 1) {
            $windowMinutes = 10;
        }

        try {
            $targetDate = $dateInput ? Carbon::parse($dateInput)->startOfDay() : Carbon::today()->startOfDay();
        } catch (\Throwable $e) {
            $this->error('Invalid date format. Use Y-m-d.');
            return self::FAILURE;
        }

        $dateString = $targetDate->toDateString();
        $now = now();

        $systemUserId = User::query()->min('id');
        if (!$systemUserId) {
            $this->warn('No users found; cannot set supervisor_id for auto-present attendance.');
            return self::SUCCESS;
        }

        $this->info('Running auto-mark present for date: '.$dateString.' (window '.$windowMinutes.'m)');

        $createdCount = 0;

        Shift::query()
            ->whereDate('date', $dateString)
            ->whereIn('status', ['scheduled', 'in_progress'])
            ->whereHas('guardRelation', fn ($query) => $query->whereIn('status', Guard::ACTIVE_STATUSES))
            ->orderBy('id')
            ->chunkById(200, function ($shifts) use ($dateString, $now, $windowMinutes, $systemUserId, &$createdCount) {
                foreach ($shifts as $shift) {
                    if (!$shift->guard_id) {
                        continue;
                    }

                    $rawStart = $shift->getRawOriginal('start_time') ?? $shift->start_time;
                    $rawEnd = $shift->getRawOriginal('end_time') ?? $shift->end_time;

                    if (!$rawStart || !$rawEnd) {
                        continue;
                    }

                    try {
                        $startClock = Carbon::parse((string) $rawStart)->format('H:i:s');
                        $endClock = Carbon::parse((string) $rawEnd)->format('H:i:s');
                        $startAt = Carbon::parse($dateString.' '.$startClock);
                        $endAt = Carbon::parse($dateString.' '.$endClock);
                        if ($endAt->lessThanOrEqualTo($startAt)) {
                            $endAt = $endAt->addDay();
                        }
                    } catch (\Throwable $e) {
                        continue;
                    }

                    if ($now->lessThan($startAt)) {
                        continue;
                    }

                    if ($now->greaterThan($startAt->copy()->addMinutes($windowMinutes))) {
                        continue;
                    }

                    $attendance = DB::transaction(function () use ($shift, $dateString, $startAt, $systemUserId) {
                        $lockedShift = Shift::query()->lockForUpdate()->find($shift->id);
                        if (!$lockedShift || !in_array($lockedShift->status, ['scheduled', 'in_progress'], true)) {
                            return null;
                        }
                        $guard = Guard::query()->lockForUpdate()->find($lockedShift->guard_id);
                        if (!$guard || !in_array($guard->status, Guard::ACTIVE_STATUSES, true)) {
                            return null;
                        }

                        $hasAttendance = Attendance::query()
                            ->where('guard_id', $lockedShift->guard_id)
                            ->whereDate('date', $dateString)
                            ->lockForUpdate()
                            ->exists();
                        if ($hasAttendance) {
                            return null;
                        }

                        $attendance = new Attendance([
                            'guard_id' => $lockedShift->guard_id,
                            'supervisor_id' => $systemUserId,
                            'client_site_id' => $lockedShift->client_site_id,
                            'date' => $dateString,
                            'check_in_time' => null,
                            'check_out_time' => null,
                            'hours_worked' => null,
                            'overtime_hours' => 0,
                            'status' => 'present',
                            'check_in_notes' => 'Auto-marked present at shift start (auto-present mode).',
                            'check_out_notes' => null,
                            'backdated' => false,
                            'backdated_reason' => null,
                            'source' => 'auto_present_shift',
                        ]);
                        $attendance->save();

                        Shift::query()
                            ->whereKey($lockedShift->id)
                            ->update([
                                'status' => 'in_progress',
                                'actual_start_time' => $lockedShift->actual_start_time ?? $startAt,
                            ]);

                        app(StandbyCoverageService::class)->recordCheckIn($attendance);

                        return $attendance;
                    });
                    if (!$attendance) {
                        continue;
                    }

                    $createdCount++;

                    try {
                        event(new \App\Events\AttendanceUpdated($attendance->id, 'Auto-marked present from shift', [
                            'guard_id' => $attendance->guard_id,
                            'client_site_id' => $attendance->client_site_id,
                            'status' => $attendance->status,
                            'date' => $attendance->date?->toDateString(),
                            'source' => $attendance->source,
                        ]));
                    } catch (\Throwable $e) {}
                }
            });

        $this->info("Created {$createdCount} auto-present attendance records.");

        return self::SUCCESS;
    }
}
