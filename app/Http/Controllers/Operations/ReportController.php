<?php

namespace App\Http\Controllers\Operations;

use App\Http\Controllers\Controller;
use App\Models\Down;
use App\Models\Guards\Attendance;
use App\Models\Incident;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The Operations reporting surface.
 *
 * Operations does not own a report page. Master item 2.4 routes it into the
 * unified `Reports/Index` with `mode => 'operations'`, which is exactly how
 * Control Room and Zone Commander already reach it - one page, one route, a
 * mode. The three bespoke pages this controller used to render are retired:
 * `Operations/Reports/Attendance.tsx` and `Operations/Reports/Incidents.tsx`
 * are sections of the unified page now, and `Operations/Reports/
 * Deployments.tsx` was a "coming soon" placeholder with nothing behind it.
 *
 * Every figure is built by the private helper that owns it, so the summary row
 * and the table below it can never disagree.
 */
class ReportController extends Controller
{
    /** Rows per page for each of the three tables on the page. */
    private const PER_PAGE = 20;

    public function index(Request $request): Response
    {
        $date = (string) $request->input('date', Carbon::today()->toDateString());

        return Inertia::render('Reports/Index', [
            'mode' => 'operations',
            'operationsDate' => $date,
            'operationsStats' => $this->attendanceStats($date),
            'operationsAttendance' => $this->attendanceRows($date),
            'operationsIncidents' => $this->incidentRows(),
            'operationsDowns' => $this->downRows(),
        ]);
    }

    /**
     * The day's attendance counters, in one aggregated query.
     *
     * Four separate COUNTs would be four round trips and could disagree with
     * each other if a row changed between them.
     *
     * @return array{total: int, checked_in: int, checked_out: int, absent: int}
     */
    private function attendanceStats(string $date): array
    {
        $row = Attendance::query()
            ->whereDate('date', $date)
            ->selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN check_in_time IS NOT NULL THEN 1 ELSE 0 END) as checked_in,
                SUM(CASE WHEN check_out_time IS NOT NULL THEN 1 ELSE 0 END) as checked_out,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent
            ")
            ->first();

        return [
            'total' => (int) ($row->total ?? 0),
            'checked_in' => (int) ($row->checked_in ?? 0),
            'checked_out' => (int) ($row->checked_out ?? 0),
            'absent' => (int) ($row->absent ?? 0),
        ];
    }

    /**
     * The day's attendance rows, paginated.
     *
     * The page name is `attendance_page` rather than `page` because the page
     * carries three independent paginators; sharing one page parameter would
     * move all three at once.
     */
    private function attendanceRows(string $date): LengthAwarePaginator
    {
        return Attendance::with(['guardRelation', 'clientSite.client'])
            ->whereDate('date', $date)
            ->orderByDesc('check_in_time')
            ->paginate(self::PER_PAGE, ['*'], 'attendance_page')
            ->withQueryString()
            ->through(fn (Attendance $record) => [
                'id' => $record->id,
                'date' => $record->date?->toDateString(),
                'guard_name' => $record->guardRelation->name ?? 'Unknown',
                'employee_id' => $record->guardRelation->employee_id ?? 'N/A',
                'site_name' => $record->clientSite?->name,
                'client_name' => $record->clientSite?->client?->name,
                'check_in' => $record->check_in_time?->format('H:i'),
                'check_out' => $record->check_out_time?->format('H:i'),
                'status' => $record->status,
                'hours_worked' => (float) ($record->hours_worked ?? 0),
            ]);
    }

    /** The most recent incidents, paginated. */
    private function incidentRows(): LengthAwarePaginator
    {
        return Incident::with(['reporter', 'client', 'clientSite'])
            ->orderByDesc('created_at')
            ->paginate(self::PER_PAGE, ['*'], 'incidents_page')
            ->withQueryString()
            ->through(fn (Incident $incident) => [
                'id' => $incident->id,
                'title' => $incident->title,
                'description' => (string) ($incident->description ?? ''),
                'severity' => $incident->severity,
                'status' => $incident->status,
                'created_at' => $incident->created_at?->toIso8601String(),
                'reporter_name' => $incident->reporter?->name,
                'client_name' => $incident->client?->name,
                'site_name' => $incident->clientSite?->name,
            ]);
    }

    /** The most recent downs, paginated. */
    private function downRows(): LengthAwarePaginator
    {
        return Down::with(['reporter', 'client', 'clientSite'])
            ->orderByDesc('created_at')
            ->paginate(self::PER_PAGE, ['*'], 'downs_page')
            ->withQueryString()
            ->through(fn (Down $down) => [
                'id' => $down->id,
                'title' => $down->title,
                'description' => (string) ($down->description ?? ''),
                'type' => $down->type,
                'status' => $down->status,
                'created_at' => $down->created_at?->toIso8601String(),
                'reporter_name' => $down->reporter?->name,
                'client_name' => $down->client?->name,
                'site_name' => $down->clientSite?->name,
            ]);
    }
}
