<?php

namespace App\Services;

use App\Models\Guards\Attendance;
use App\Models\Guards\GuardCoverageAssignment;
use App\Models\Guards\Shift as GuardShift;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;

class StandbyCoverageService
{
    /**
     * Keep the absence visible and mark its linked standby assignment as covered
     * when the standby guard checks in.
     */
    public function recordCheckIn(Attendance $coveringAttendance): void
    {
        if (
            $coveringAttendance->check_out_time
            || (!$coveringAttendance->check_in_time && !in_array($coveringAttendance->status, ['present', 'late'], true))
        ) {
            return;
        }

        $assignments = GuardCoverageAssignment::query()
            ->with('shift')
            ->where('covering_guard_id', $coveringAttendance->guard_id)
            ->whereDate('date', $coveringAttendance->date)
            ->where('coverage_type', 'standby')
            ->whereIn('status', ['scheduled', 'covered'])
            ->lockForUpdate()
            ->get();

        foreach ($assignments as $assignment) {
            $coverageNote = 'Standby cover for guard #'.$assignment->covered_guard_id.'.';
            $coveringNotes = trim((string) $coveringAttendance->check_in_notes);
            if (!str_contains($coveringNotes, $coverageNote)) {
                $coveringAttendance->check_in_notes = trim($coveringNotes.' '.$coverageNote);
                $coveringAttendance->save();
            }

            $coveredAttendance = Attendance::query()
                ->where('guard_id', $assignment->covered_guard_id)
                ->whereDate('date', $assignment->date)
                ->lockForUpdate()
                ->first();

            if (!$coveredAttendance) {
                $coveredAttendance = new Attendance([
                    'guard_id' => $assignment->covered_guard_id,
                    'supervisor_id' => $assignment->assigned_by ?? Auth::id(),
                    'client_site_id' => $assignment->client_site_id,
                    'date' => $assignment->date,
                    'hours_worked' => 0,
                    'overtime_hours' => 0,
                    'status' => 'absent',
                    'check_in_notes' => 'Marked absent; standby cover checked in.',
                    'backdated' => false,
                    'source' => 'control_room_mark_absent',
                ]);
            } else {
                $hasRecordedAttendance = $coveredAttendance->check_in_time !== null
                    || in_array($coveredAttendance->status, ['present', 'late'], true);
                if (!$hasRecordedAttendance) {
                    $coveredAttendance->status = 'absent';
                }
                $coverageNote = 'Standby cover checked in at '
                    .($coveringAttendance->check_in_time ?? $assignment->shift?->start_time)?->format('H:i')
                    .'.';
                $existingNotes = trim((string) $coveredAttendance->check_in_notes);
                if (!str_contains($existingNotes, $coverageNote)) {
                    $coveredAttendance->check_in_notes = trim($existingNotes.' '.$coverageNote);
                }
            }

            $coveredAttendance->save();
            $assignment->status = 'covered';
            $assignment->save();

            if ($assignment->shift_id) {
                $shift = GuardShift::query()->lockForUpdate()->find($assignment->shift_id);
                if ($shift && in_array($shift->status, ['scheduled', 'in_progress'], true)) {
                    GuardShift::query()
                        ->whereKey($shift->id)
                        ->update([
                            'status' => 'in_progress',
                            'actual_start_time' => $shift->actual_start_time
                                ?? $coveringAttendance->check_in_time
                                ?? $shift->start_time,
                        ]);
                }
            }
        }
    }

    /**
     * Resolve a reusable template clock time into a date-aware shift window.
     *
     * @return array{start: Carbon, end: Carbon}
     */
    public static function shiftWindow(string $date, string $startTime, string $endTime): array
    {
        $start = Carbon::parse($date.' '.$startTime);
        $end = Carbon::parse($date.' '.$endTime);
        if ($end->lessThanOrEqualTo($start)) {
            $end->addDay();
        }

        return ['start' => $start, 'end' => $end];
    }
}
