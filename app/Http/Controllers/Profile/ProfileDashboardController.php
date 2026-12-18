<?php

namespace App\Http\Controllers\Profile;

use App\Http\Controllers\Controller;
use App\Models\Commission;
use App\Models\Guards\Guard;
use App\Models\PayrollEntry;
use App\Models\User;
use App\Services\Finance\PayrollPayslipService;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class ProfileDashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) abort(403);

        $pendingCommissions = Commission::where('user_id', $user->id)
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->get(['id','source','client_id','amount','status','created_at']);

        $recentCommissions = Commission::where('user_id', $user->id)
            ->whereIn('status', ['claimed','rejected'])
            ->orderByDesc('created_at')
            ->limit(20)
            ->get(['id','source','client_id','amount','status','claimed_at','created_at']);

        $entries = PayrollEntry::query()
            ->where('payee_type', 'user')
            ->where('payee_id', $user->id)
            ->get(['base_amount','allowances','deductions','gross','net']);

        $totals = [
            'salary_total' => $entries->sum('base_amount'),
            'net_total' => $entries->sum('net'),
            'allowances_total' => 0,
            'overtime_total' => 0,
        ];
        foreach ($entries as $e) {
            $allow = is_array($e->allowances) ? $e->allowances : [];
            $sumAllow = 0;
            foreach ($allow as $k => $v) {
                $amt = is_array($v) && isset($v['amount']) ? (float)$v['amount'] : (float)$v;
                $sumAllow += $amt;
                if (is_string($k) && strtolower($k) === 'overtime') {
                    $totals['overtime_total'] += $amt;
                }
            }
            $totals['allowances_total'] += $sumAllow;
        }

        return Inertia::render('Profile/Dashboard', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone ?? null,
                'avatar_url' => $user->avatar_path ? asset('storage/' . ltrim($user->avatar_path, '/')) : null,
                'employee_id' => $user->employee_id,
                'department' => $user->department,
                'role' => $user->getRoleNames()->first() ?? 'team_member',
                'created_at' => $user->created_at?->toISOString(),
            ],
            'commissions' => [
                'pending' => $pendingCommissions,
                'recent' => $recentCommissions,
            ],
            'payroll' => [
                'totals' => $totals,
            ],
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => session('status'),
        ]);
    }

    public function claim(Commission $commission)
    {
        $user = Auth::user();
        if (!$user) abort(403);
        if ($commission->user_id !== $user->id || $commission->status !== 'pending') {
            abort(403);
        }
        $commission->update([
            'status' => 'claimed',
            'claimed_at' => now(),
            'claimed_by' => $user->id,
        ]);
        return back();
    }

    public function payslips(Request $request)
    {
        $entries = $this->availablePayslipEntries($request->user())
            ->with('run:id,period_start,period_end,payroll_group,payment_status,paid_at')
            ->get();

        return response()->json([
            'payslips' => $entries->map(fn (PayrollEntry $entry): array => [
                'id' => $entry->id,
                'period_start' => $entry->run->period_start->toDateString(),
                'period_end' => $entry->run->period_end->toDateString(),
                'payroll_group' => $entry->run->payroll_group,
                'gross' => (float) $entry->gross,
                'net' => (float) $entry->net,
                'payment_status' => $entry->run->payment_status,
                'paid_at' => $entry->run->paid_at?->toDateString(),
                'download_url' => route('profile.payslips.download', $entry),
            ])->all(),
        ]);
    }

    public function downloadPayslip(Request $request, PayrollEntry $entry, PayrollPayslipService $payslips): Response
    {
        $entry = $this->availablePayslipEntries($request->user())
            ->with('run')
            ->whereKey($entry->id)
            ->firstOrFail();
        $payslip = collect($payslips->payslips($entry->run))->firstWhere('entry_id', $entry->id);
        abort_if($payslip === null, 404);
        $filename = sprintf('payslip-%s-%s.pdf', $entry->run->id, $entry->id);

        return response($payslips->pdf($entry->run, [$payslip]), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    private function availablePayslipEntries(User $user)
    {
        $guardIds = $user->employee_id
            ? Guard::withTrashed()->where('employee_id', $user->employee_id)->pluck('id')
            : collect();

        return PayrollEntry::query()
            ->whereHas('run', fn ($query) => $query
                ->where('approval_status', 'approved')
                ->where('status', 'processed'))
            ->where(function ($query) use ($user, $guardIds) {
                $query->where(fn ($userEntries) => $userEntries
                    ->where('payee_type', 'user')
                    ->where('payee_id', $user->id));

                if ($guardIds->isNotEmpty()) {
                    $query->orWhere(fn ($guardEntries) => $guardEntries
                        ->where('payee_type', 'guard')
                        ->whereIn('payee_id', $guardIds));
                }
            })
            ->orderByDesc('payroll_run_id')
            ->orderByDesc('id');
    }
}
