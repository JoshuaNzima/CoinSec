<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Models\Guards\Attendance;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceReadOnlyController extends Controller
{
    private const FINANCE_ROLES = [
        'finance_officer',
        'accountant',
        'finance',
        'accounting',
        'finance_manager',
    ];

    public function index(Request $request): Response
    {
        abort_unless($request->user()->hasAnyRole([...self::FINANCE_ROLES, 'super_admin']), 403);

        $filters = $request->validate([
            'date' => ['nullable', 'date'],
            'status' => ['nullable', 'string', 'max:30'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);
        $date = $filters['date'] ?? now()->toDateString();

        $query = Attendance::query()
            ->with([
                'guardRelation:id,name,employee_id',
                'supervisor:id,name',
                'clientSite:id,name',
            ])
            ->whereDate('date', $date)
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->whereHas('guardRelation', fn ($guards) => $guards
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%"));
            });

        $attendance = $query
            ->orderByDesc('check_in_time')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Attendance $record) => [
                'id' => $record->id,
                'date' => $record->date?->toDateString(),
                'guard' => $record->guardRelation ? [
                    'name' => $record->guardRelation->name,
                    'employee_id' => $record->guardRelation->employee_id,
                ] : null,
                'supervisor' => $record->supervisor?->name,
                'site' => $record->clientSite?->name,
                'check_in' => $record->check_in_time?->format('H:i'),
                'check_out' => $record->check_out_time?->format('H:i'),
                'hours_worked' => (float) ($record->hours_worked ?? 0),
                'status' => $record->status,
            ]);

        return Inertia::render('Finance/Attendance/Index', [
            'attendance' => $attendance,
            'filters' => [
                'date' => $date,
                'status' => $filters['status'] ?? '',
                'search' => $filters['search'] ?? '',
            ],
        ]);
    }
}
