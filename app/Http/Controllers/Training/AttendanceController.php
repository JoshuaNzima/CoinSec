<?php

namespace App\Http\Controllers\Training;

use App\Http\Controllers\Controller;
use App\Models\Training\Trainee;
use App\Models\Training\TraineeAttendance;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Carbon\Carbon;

class AttendanceController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'date' => ['sometimes', 'date_format:Y-m-d'],
            'trainee_id' => ['nullable', 'integer', 'exists:training_trainees,id'],
        ]);
        $date = $filters['date'] ?? today()->toDateString();
        $traineeId = $filters['trainee_id'] ?? null;

        $trainees = Trainee::with(['attendance' => function ($q) use ($date) {
            $q->whereDate('date', $date);
        }])
            ->where('status', 'in_training')
            ->orderBy('name')
            ->get();

        $attendanceSummary = TraineeAttendance::whereBetween('date', [
            Carbon::parse($date)->startOfMonth(),
            Carbon::parse($date)->endOfMonth()
        ])
            ->selectRaw('trainee_id, status, COUNT(*) as count')
            ->groupBy('trainee_id', 'status')
            ->get();

        $history = [];
        if ($traineeId) {
            $history = TraineeAttendance::where('trainee_id', $traineeId)
                ->whereBetween('date', [Carbon::parse($date)->subDays(30), $date])
                ->with('recorder:id,name')
                ->orderBy('date', 'desc')
                ->get();
        }

        return Inertia::render('Training/Attendance/Index', [
            'trainees' => $trainees,
            'summary' => $attendanceSummary,
            'history' => $history,
            'filters' => [
                'date' => $date,
                'trainee_id' => $traineeId,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'trainee_id' => ['required', 'exists:training_trainees,id'],
            'date' => ['required', 'date'],
            'check_in_time' => ['nullable', 'date_format:H:i'],
            'check_out_time' => ['nullable', 'date_format:H:i'],
            'status' => ['required', 'in:present,absent,late,excused'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $validated['recorded_by'] = auth()->id();

        $attendance = TraineeAttendance::updateOrCreate(
            [
                'trainee_id' => $validated['trainee_id'],
                'date' => $validated['date'],
            ],
            $validated
        );

        return response()->json([
            'success' => true,
            'message' => 'Attendance recorded successfully',
            'attendance' => $attendance,
        ]);
    }

    public function bulkStore(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'date' => ['required', 'date'],
            'attendances' => ['required', 'array', 'min:1'],
            'attendances.*.trainee_id' => ['required', 'exists:training_trainees,id'],
            'attendances.*.status' => ['required', 'in:present,absent,late,excused'],
            'attendances.*.check_in_time' => ['nullable', 'date_format:H:i'],
            'attendances.*.check_out_time' => ['nullable', 'date_format:H:i'],
            'attendances.*.notes' => ['nullable', 'string', 'max:500'],
        ]);

        $date = $validated['date'];
        $recordedBy = auth()->id();

        DB::transaction(function () use ($validated, $date, $recordedBy) {
            foreach ($validated['attendances'] as $attendance) {
                TraineeAttendance::updateOrCreate(
                    [
                        'trainee_id' => $attendance['trainee_id'],
                        'date' => $date,
                    ],
                    [
                        'status' => $attendance['status'],
                        'check_in_time' => $attendance['check_in_time'] ?? null,
                        'check_out_time' => $attendance['check_out_time'] ?? null,
                        'notes' => $attendance['notes'] ?? null,
                        'recorded_by' => $recordedBy,
                    ]
                );
            }
        });

        return back()->withSuccess('Attendance saved successfully.');
    }

    public function report(Request $request): Response
    {
        $filters = $request->validate([
            'start_date' => ['sometimes', 'date_format:Y-m-d'],
            'end_date' => ['sometimes', 'date_format:Y-m-d'],
            'trainee_id' => ['nullable', 'integer', 'exists:training_trainees,id'],
        ]);
        $startDate = $filters['start_date'] ?? today()->subDays(30)->toDateString();
        $endDate = $filters['end_date'] ?? today()->toDateString();
        $traineeId = $filters['trainee_id'] ?? null;

        if (Carbon::parse($endDate)->lt(Carbon::parse($startDate))) {
            throw ValidationException::withMessages([
                'end_date' => 'The end date must be on or after the start date.',
            ]);
        }

        $query = TraineeAttendance::with(['trainee:id,name', 'recorder:id,name'])
            ->whereDate('date', '>=', $startDate)
            ->whereDate('date', '<=', $endDate);

        if ($traineeId) {
            $query->where('trainee_id', $traineeId);
        }

        $attendanceRecords = $query->orderBy('date', 'desc')->paginate(50)->withQueryString();

        $summary = TraineeAttendance::query()
            ->whereDate('date', '>=', $startDate)
            ->whereDate('date', '<=', $endDate)
            ->when($traineeId, fn ($q) => $q->where('trainee_id', $traineeId))
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        return Inertia::render('Training/Attendance/Report', [
            'records' => $attendanceRecords,
            'summary' => $summary,
            'trainees' => Trainee::orderBy('name')->get(['id', 'name']),
            'filters' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
                'trainee_id' => $traineeId,
            ],
        ]);
    }

    public function traineeHistory(Request $request, Trainee $trainee): JsonResponse
    {
        $startDate = $request->input('start_date', today()->subDays(90)->toDateString());
        $endDate = $request->input('end_date', today()->toDateString());

        $attendance = TraineeAttendance::where('trainee_id', $trainee->id)
            ->whereBetween('date', [$startDate, $endDate])
            ->with('recorder:id,name')
            ->orderBy('date', 'desc')
            ->get();

        $summary = [
            'present' => $attendance->where('status', 'present')->count(),
            'absent' => $attendance->where('status', 'absent')->count(),
            'late' => $attendance->where('status', 'late')->count(),
            'excused' => $attendance->where('status', 'excused')->count(),
            'total' => $attendance->count(),
        ];

        return response()->json([
            'success' => true,
            'attendance' => $attendance,
            'summary' => $summary,
        ]);
    }
}
