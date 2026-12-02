<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Guards\Shift;
use App\Models\Guards\Attendance;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardCoverageAssignment;
use App\Models\Setting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AutoMarkAbsentAttendance extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'attendance:auto-mark-absent {date? : Target date in Y-m-d format (defaults to yesterday)}';

    /**
     * The console command description.
     */
    protected $description = 'Automatically create absent attendance records for guards who had shifts but no attendance.';

    public function handle(): int
    {
        $methods = Setting::getAttendanceMethods();

        $autoAbsent = filter_var($methods['auto_absent'], FILTER_VALIDATE_BOOLEAN);
        $autoPresent = filter_var($methods['auto_present'], FILTER_VALIDATE_BOOLEAN);
        if ($autoAbsent && $autoPresent) {
            $this->error('Auto-Present and Auto-Absent are both enabled. Select one attendance mode in Super Admin settings.');
            return self::FAILURE;
        }

        if (!$autoAbsent) {
            $this->info('Auto-Absent is disabled.');
            return self::SUCCESS;
        }

        $dateInput = $this->argument('date');

        $systemUserId = User::query()->min('id');
        if (!$systemUserId) {
            $this->warn('No users found; cannot set supervisor_id for auto-absent attendance.');
            return self::SUCCESS;
        }

        if ($dateInput) {
            try {
                $targetDate = Carbon::parse($dateInput)->startOfDay();
            } catch (\Throwable $e) {
                $this->error('Invalid date format. Use Y-m-d.');
                return self::FAILURE;
            }
        } else {
            // Default to yesterday so we do not interfere with the current day / backdating window
            $targetDate = Carbon::yesterday()->startOfDay();
        }

        $dateString = $targetDate->toDateString();
        $this->info('Running auto-mark absent for date: '.$dateString);

        $createdCount = 0;
        $updatedShifts = 0;

        Shift::query()
            ->whereDate('date', $dateString)
            ->whereIn('status', ['scheduled', 'in_progress'])
            ->whereHas('guardRelation', fn ($query) => $query->whereIn('status', Guard::ACTIVE_STATUSES))
            ->orderBy('id')
            ->chunkById(200, function ($shifts) use ($dateString, $systemUserId, &$createdCount, &$updatedShifts) {
                $byGuard = $shifts->groupBy('guard_id');

                foreach ($byGuard as $guardId => $guardShifts) {
                    if (!$guardId) {
                        continue;
                    }

                    if ($guardShifts->contains(fn (Shift $shift) => $shift->actual_start_time !== null)) {
                        continue;
                    }

                    [$attendance, $missedCount] = DB::transaction(function () use ($guardId, $guardShifts, $dateString, $systemUserId) {
                        $guard = Guard::query()->lockForUpdate()->find($guardId);
                        if (!$guard || !in_array($guard->status, Guard::ACTIVE_STATUSES, true)) {
                            return [null, 0];
                        }

                        $lockedShifts = Shift::query()
                            ->whereIn('id', $guardShifts->pluck('id'))
                            ->whereIn('status', ['scheduled', 'in_progress'])
                            ->lockForUpdate()
                            ->get();
                        if ($lockedShifts->isEmpty() || $lockedShifts->contains(fn (Shift $shift) => $shift->actual_start_time !== null)) {
                            return [null, 0];
                        }

                        $hasAttendance = Attendance::query()
                            ->where('guard_id', $guardId)
                            ->whereDate('date', $dateString)
                            ->lockForUpdate()
                            ->exists();
                        if ($hasAttendance) {
                            return [null, 0];
                        }

                        $firstShift = $lockedShifts->sortBy('start_time')->first();
                        $attendance = new Attendance([
                            'guard_id' => $guardId,
                            'supervisor_id' => $systemUserId,
                            'client_site_id' => $firstShift?->client_site_id,
                            'date' => $dateString,
                            'check_in_time' => null,
                            'check_out_time' => null,
                            'hours_worked' => 0,
                            'overtime_hours' => 0,
                            'status' => 'absent',
                            'check_in_notes' => 'Auto-marked absent based on scheduled shift.',
                            'check_out_notes' => null,
                            'backdated' => false,
                            'backdated_reason' => null,
                            'source' => 'auto_absent_shift',
                        ]);
                        $attendance->save();

                        $missedShiftIds = [];
                        foreach ($lockedShifts as $shift) {
                            if (!in_array($shift->status, ['scheduled', 'in_progress'], true) || $shift->actual_start_time) {
                                continue;
                            }
                            $missedShiftIds[] = $shift->id;
                            Shift::query()
                                ->whereKey($shift->id)
                                ->update([
                                    'status' => 'missed',
                                    'reason_for_cancellation' => trim(($shift->reason_for_cancellation ?: '').' Auto-marked as missed due to no attendance.'),
                                ]);
                        }

                        if ($missedShiftIds !== []) {
                            GuardCoverageAssignment::query()
                                ->whereIn('shift_id', $missedShiftIds)
                                ->where('status', 'scheduled')
                                ->update(['status' => 'missed']);
                        }

                        return [$attendance, count($missedShiftIds)];
                    });
                    if (!$attendance) {
                        continue;
                    }
                    $createdCount++;
                    $updatedShifts += $missedCount;

                    // Fire event so dashboards/alerts pick up the new absent record
                    try {
                        event(new \App\Events\AttendanceUpdated($attendance->id, 'Auto-marked absent from shift', [
                            'guard_id' => $attendance->guard_id,
                            'client_site_id' => $attendance->client_site_id,
                            'status' => $attendance->status,
                            'date' => $attendance->date?->toDateString(),
                            'source' => $attendance->source,
                        ]));
                    } catch (\Throwable $e) {
                        // no-op for background job
                    }
                }
            });

        $this->info("Created {$createdCount} absent attendance records. Updated {$updatedShifts} shifts to missed.");

        return self::SUCCESS;
    }
}
