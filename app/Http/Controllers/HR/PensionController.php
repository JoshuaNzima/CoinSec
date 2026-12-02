<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\HR\HrPensionEnrollment;
use App\Models\HR\HrPensionScheme;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Notification;
use App\Models\User;
use App\Notifications\GenericDbNotification;

class PensionController extends Controller
{
    public function index(Request $request): \Inertia\Response {
        $schemeSearch = (string) $request->query('scheme_search', '');
        $schemeStatus = (string) $request->query('scheme_status', '');
        $filterSchemeId = (int) $request->query('scheme_id', 0);
        $memberStatus = (string) $request->query('member_status', '');
        $memberSearch = (string) $request->query('member_search', '');
        $perPage = (int) ($request->query('per_page', 15));

        $schemes = HrPensionScheme::query()
            ->when($schemeSearch !== '', fn($q) => $q->where(function($qq) use ($schemeSearch){
                $qq->where('name', 'like', "%$schemeSearch%")
                   ->orWhere('provider', 'like', "%$schemeSearch%")
                   ->orWhere('plan', 'like', "%$schemeSearch%");
            }))
            ->when($schemeStatus !== '', fn($q) => $q->where('status', $schemeStatus))
            ->orderBy('name')
            ->paginate(10)
            ->through(fn($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'provider' => $s->provider,
                'plan' => $s->plan,
                'status' => $s->status,
                'created_at' => optional($s->created_at)->toDateTimeString(),
            ])
            ->withQueryString();

        $enrollments = HrPensionEnrollment::with(['scheme:id,name','guardRelation:id,name,employee_id'])
            ->when($filterSchemeId > 0, fn($q) => $q->where('hr_pension_scheme_id', $filterSchemeId))
            ->when($memberStatus !== '', fn($q) => $q->where('status', $memberStatus))
            ->when($memberSearch !== '', function ($q) use ($memberSearch) {
                $q->whereHas('guardRelation', function ($qq) use ($memberSearch) {
                    $qq->where('name', 'like', "%$memberSearch%")
                       ->orWhere('employee_id', 'like', "%$memberSearch%");
                });
            })
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->through(function ($m) {
                return [
                    'id' => $m->id,
                    'member_no' => $m->member_no,
                    'status' => $m->status,
                    'start_date' => optional($m->start_date)->toDateString(),
                    'end_date' => optional($m->end_date)->toDateString(),
                    'scheme' => $m->scheme ? [ 'id' => $m->scheme->id, 'name' => $m->scheme->name ] : null,
                    'guard' => $m->guardRelation ? [ 'id' => $m->guardRelation->id, 'name' => $m->guardRelation->name, 'employee_id' => $m->guardRelation->employee_id ] : null,
                    'created_at' => optional($m->created_at)->toDateTimeString(),
                ];
            })
            ->withQueryString();

        $guardOptions = Guard::orderBy('name')->limit(200)->get(['id','name','employee_id'])
            ->map(fn($g) => ['id' => $g->id, 'name' => $g->name, 'employee_id' => $g->employee_id]);

        return Inertia::render('HR/Pensions', [
            'schemes' => $schemes,
            'enrollments' => $enrollments,
            'guards' => $guardOptions,
            'filters' => [
                'scheme_search' => $schemeSearch,
                'scheme_status' => $schemeStatus,
                'scheme_id' => $filterSchemeId,
                'member_status' => $memberStatus,
                'member_search' => $memberSearch,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeScheme(Request $request): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'provider' => ['nullable','string','max:255'],
            'plan' => ['nullable','string','max:255'],
            'status' => ['required','in:active,inactive'],
        ]);
        $data['created_by'] = optional($request->user())->id;
        HrPensionScheme::create($data);
        return back()->with('success', 'Scheme created');
    }

    public function updateScheme(Request $request, HrPensionScheme $scheme): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'name' => ['sometimes','string','max:255'],
            'provider' => ['nullable','string','max:255'],
            'plan' => ['nullable','string','max:255'],
            'status' => ['sometimes','in:active,inactive'],
        ]);
        $scheme->update($data);
        return back()->with('success', 'Scheme updated');
    }

    public function destroyScheme(HrPensionScheme $scheme): \Illuminate\Http\RedirectResponse {
        $scheme->delete();
        return back()->with('success', 'Scheme deleted');
    }

    public function storeEnrollment(Request $request): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'hr_pension_scheme_id' => ['required','exists:hr_pension_schemes,id'],
            'guard_id' => ['required','exists:guards,id'],
            'start_date' => ['nullable','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
            'member_no' => ['nullable','string','max:100'],
            'status' => ['required','in:active,inactive,cancelled'],
        ]);
        if (empty($data['start_date'])) $data['start_date'] = now()->toDateString();
        $data['created_by'] = optional($request->user())->id;
        $enrollment = HrPensionEnrollment::create($data);

        // Notify HR managers of new pension enrollment
        try {
            $recipients = User::permission('hr.employees.manage')->get();
            if ($recipients->isEmpty()) {
                $recipients = User::role('super_admin')->get();
            }
            if ($recipients->isNotEmpty()) {
                $enrollment->loadMissing(['scheme:id,name','guardRelation:id,name,employee_id']);
                $payload = [
                    'title' => 'New Pension Enrollment',
                    'message' => sprintf('%s enrolled to %s', optional($enrollment->guardRelation)->name ?? 'Guard', optional($enrollment->scheme)->name ?? 'Scheme'),
                    'url' => route('hr.pensions.index'),
                ];
                Notification::send($recipients, new GenericDbNotification($payload));
            }
        } catch (\Throwable $e) {
            // swallow
        }
        return back()->with('success', 'Enrollment created');
    }

    public function updateEnrollment(Request $request, HrPensionEnrollment $enrollment): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'start_date' => ['nullable','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
            'member_no' => ['nullable','string','max:100'],
            'status' => ['nullable','in:active,inactive,cancelled'],
        ]);
        $enrollment->update($data);

        // Notify HR managers of enrollment update
        try {
            $recipients = User::permission('hr.employees.manage')->get();
            if ($recipients->isEmpty()) {
                $recipients = User::role('super_admin')->get();
            }
            if ($recipients->isNotEmpty()) {
                $enrollment->loadMissing(['scheme:id,name','guardRelation:id,name,employee_id']);
                $payload = [
                    'title' => 'Pension Enrollment Updated',
                    'message' => sprintf('%s enrollment on %s updated', optional($enrollment->guardRelation)->name ?? 'Guard', optional($enrollment->scheme)->name ?? 'Scheme'),
                    'url' => route('hr.pensions.index'),
                ];
                Notification::send($recipients, new GenericDbNotification($payload));
            }
        } catch (\Throwable $e) {
            // swallow
        }
        return back()->with('success', 'Enrollment updated');
    }

    public function destroyEnrollment(HrPensionEnrollment $enrollment): \Illuminate\Http\RedirectResponse {
        $enrollment->delete();
        return back()->with('success', 'Enrollment deleted');
    }

    public function enrollmentsExport(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse {
        $filterSchemeId = (int) $request->query('scheme_id', 0);
        $memberStatus = (string) $request->query('member_status', '');
        $memberSearch = (string) $request->query('member_search', '');

        $items = HrPensionEnrollment::with(['scheme:id,name','guardRelation:id,name,employee_id'])
            ->when($filterSchemeId > 0, fn($q) => $q->where('hr_pension_scheme_id', $filterSchemeId))
            ->when($memberStatus !== '', fn($q) => $q->where('status', $memberStatus))
            ->when($memberSearch !== '', function ($q) use ($memberSearch) {
                $q->whereHas('guardRelation', function ($qq) use ($memberSearch) {
                    $qq->where('name', 'like', "%$memberSearch%")
                       ->orWhere('employee_id', 'like', "%$memberSearch%");
                });
            })
            ->orderByDesc('created_at')
            ->get();

        $filename = 'pension_enrollments_' . now()->format('Ymd_His') . '.csv';
        $rows = [];
        $rows[] = ['ID','Scheme','Employee ID','Guard Name','Member No','Status','Start Date','End Date','Created At'];
        foreach ($items as $m) {
            $rows[] = [
                $m->id,
                optional($m->scheme)->name,
                optional($m->guardRelation)->employee_id,
                optional($m->guardRelation)->name,
                $m->member_no,
                $m->status,
                optional($m->start_date)->toDateString(),
                optional($m->end_date)->toDateString(),
                optional($m->created_at)->toDateTimeString(),
            ];
        }

        $callback = function () use ($rows) {
            $FH = fopen('php://output', 'w');
            foreach ($rows as $r) fputcsv($FH, $r);
            fclose($FH);
        };

        return response()->streamDownload($callback, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }
}
