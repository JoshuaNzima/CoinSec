<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\HR\HrBenefit;
use App\Models\HR\HrBenefitEnrollment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class HrBenefitController extends Controller
{
    public function index(Request $request): \Inertia\Response {
        $perPage = (int) $request->query('perPage', 15);
        $q = (string) $request->query('q', '');
        $category = (string) $request->query('category', '');
        $active = $request->query('active');

        $benefits = HrBenefit::withCount(['enrollments' => function($q){ $q->where('status','active'); }])
            ->when(strlen($q) > 0, function($qq) use ($q){
                $qq->where('name','like',"%$q%")
                   ->orWhere('code','like',"%$q%")
                   ->orWhere('description','like',"%$q%");
            })
            ->when(strlen($category) > 0, fn($qq) => $qq->where('category', $category))
            ->when($active !== null && $active !== '', function($qq) use ($active){
                $qq->where('active', filter_var($active, FILTER_VALIDATE_BOOLEAN));
            })
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $enrollments = HrBenefitEnrollment::with([
            'benefit:id,name,code',
            'guardRelation:id,name,employee_id',
            'user:id,name,employee_id',
        ])
            ->orderByDesc('created_at')
            ->paginate(15)
            ->through(function($en){
                return [
                    'id' => $en->id,
                    'status' => $en->status,
                    'amount' => $en->amount,
                    'start_date' => optional($en->start_date)->toDateString(),
                    'end_date' => optional($en->end_date)->toDateString(),
                    'benefit' => $en->benefit ? [
                        'id' => $en->benefit->id,
                        'name' => $en->benefit->name,
                        'code' => $en->benefit->code,
                    ] : null,
                    'employee' => ($en->user ?? $en->guardRelation) ? [
                        'id' => ($en->user ?? $en->guardRelation)->id,
                        'name' => ($en->user ?? $en->guardRelation)->name,
                        'employee_id' => ($en->user ?? $en->guardRelation)->employee_id,
                        'is_legacy_guard' => $en->user === null,
                    ] : null,
                ];
            })
            ->withQueryString();

        $officers = $this->officerManagerQuery()->orderBy('name')->get(['id','name','employee_id']);

        return Inertia::render('HR/Benefits', [
            'benefits' => $benefits,
            'enrollments' => $enrollments,
            'officers' => $officers,
            'filters' => [
                'q' => $q,
                'category' => $category,
                'active' => $active,
                'perPage' => $perPage,
            ],
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'category' => ['nullable','string','max:100'],
            'active' => ['boolean'],
            'description' => ['nullable','string'],
            'start_date' => ['nullable','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
        ]);

        DB::transaction(function () use ($data): void {
            $benefit = HrBenefit::create([
                ...$data,
                'code' => 'PENDING-'.Str::uuid(),
            ]);
            $sequence = $benefit->id;
            do {
                $code = 'BEN-'.str_pad((string) $sequence, 6, '0', STR_PAD_LEFT);
                $sequence++;
            } while (HrBenefit::query()->where('code', $code)->where('id', '!=', $benefit->id)->exists());

            $benefit->code = $code;
            $benefit->save();
        });

        return back()->with('success', 'Benefit created');
    }

    public function update(Request $request, HrBenefit $benefit): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'name' => ['required','string','max:255'],
            'category' => ['nullable','string','max:100'],
            'active' => ['boolean'],
            'description' => ['nullable','string'],
            'start_date' => ['nullable','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
        ]);
        $benefit->update($data);
        return back()->with('success', 'Benefit updated');
    }

    public function destroy(HrBenefit $benefit): \Illuminate\Http\RedirectResponse {
        $benefit->delete();
        return back()->with('success', 'Benefit deleted');
    }

    public function enroll(Request $request, HrBenefit $benefit): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'user_id' => ['required','integer','exists:users,id'],
            'amount' => ['nullable','numeric','min:0','max:9999999999.99'],
            'start_date' => ['nullable','date'],
        ]);

        $officer = $this->officerManagerQuery()->whereKey($data['user_id'])->first();
        if (! $officer) {
            throw ValidationException::withMessages([
                'user_id' => 'Only active Officers & Managers can be enrolled in benefits.',
            ]);
        }

        $enrollment = HrBenefitEnrollment::create([
            'hr_benefit_id' => $benefit->id,
            'guard_id' => null,
            'user_id' => $officer->id,
            'status' => 'active',
            'amount' => $data['amount'] ?? null,
            'start_date' => $data['start_date'] ?? Carbon::today()->toDateString(),
            'created_by' => optional($request->user())->id,
        ]);
        return back()->with('success', 'Enrollment created');
    }

    public function updateEnrollment(Request $request, HrBenefitEnrollment $enrollment): \Illuminate\Http\RedirectResponse
    {
        abort_unless($enrollment->status === 'active' && $enrollment->user_id !== null, 403);

        $data = $request->validate([
            'amount' => ['nullable','numeric','min:0','max:9999999999.99'],
        ]);
        $enrollment->update(['amount' => $data['amount'] ?? null]);

        return back()->with('success', 'Benefit amount updated');
    }

    public function cancelEnrollment(HrBenefitEnrollment $enrollment): \Illuminate\Http\RedirectResponse {
        $enrollment->status = 'cancelled';
        $enrollment->end_date = Carbon::today();
        $enrollment->save();
        return back()->with('success', 'Enrollment cancelled');
    }

    public function enrollmentsExport(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse {
        $filename = 'hr_benefit_enrollments_' . now()->format('Ymd_His') . '.csv';
        $rows = [];
        $rows[] = ['ID','Benefit','Code','Employee Type','Employee','Employee ID','Amount (MWK)','Status','Start Date','End Date'];

        $items = HrBenefitEnrollment::with(['benefit:id,name,code','guardRelation:id,name,employee_id','user:id,name,employee_id'])
            ->orderByDesc('created_at')
            ->get();

        foreach ($items as $en) {
            $employee = $en->user ?? $en->guardRelation;
            $rows[] = [
                $en->id,
                optional($en->benefit)->name,
                optional($en->benefit)->code,
                $en->user ? 'Officer/Manager' : 'Legacy guard',
                optional($employee)->name,
                optional($employee)->employee_id,
                $en->amount,
                $en->status,
                optional($en->start_date)->toDateString(),
                optional($en->end_date)->toDateString(),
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

    /**
     * This matches the HR Employees "Officers & Managers" directory category.
     */
    private function officerManagerQuery(): Builder
    {
        return User::query()
            ->where('status', 'active')
            ->hrOfficersAndManagers();
    }
}
