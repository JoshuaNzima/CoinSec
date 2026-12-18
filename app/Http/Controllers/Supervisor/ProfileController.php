<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\Incentive;
use App\Models\Down;
use App\Models\Client;
use App\Models\Guards\Guard;
use App\Services\GuardScopingService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isSergeant = $user->hasRole('sergeant');

        // Get current incentive
        $currentIncentive = Incentive::where('user_id', $user->id)
            ->where('month', now()->format('Y-m'))
            ->first();

        // Get incentive history
        $incentiveHistory = Incentive::where('user_id', $user->id)
            ->orderByDesc('month')
            ->limit(12)
            ->get(['id', 'month', 'base_amount', 'penalties', 'final_amount', 'status']);

        $ytdTotal = Incentive::where('user_id', $user->id)
            ->whereYear('month', now()->year)
            ->sum('final_amount');

        // Get assignments: sites belonging to clients where this user is the supervisor
        $assignments = Client::where('supervisor_id', $user->id)
            ->where('status', 'active')
            ->with('sites')
            ->get()
            ->flatMap(function ($client) {
                return $client->sites->map(function ($site) use ($client) {
                    return [
                        'id' => $site->id,
                        'site_name' => $site->name ?? 'Unknown',
                        'client_name' => $client->name ?? 'Unknown',
                        'shift' => 'Day',
                        'status' => 'active',
                    ];
                });
            })
            ->values();

        // Get guard stats via GuardScopingService (unified supervisor/sergeant scoping)
        $guardIds = app(GuardScopingService::class)->getManagedGuardIds($user);

        $stats = [
            'total_guards' => count($guardIds),
            'active_guards' => Guard::whereIn('id', $guardIds)->where('status', 'active')->count(),
            'on_duty' => Guard::whereIn('id', $guardIds)
                ->whereHas('todayAttendance', function ($q) {
                    $q->whereNotNull('check_in_time')->whereNull('check_out_time');
                })->count(),
            'issues_today' => Down::whereDate('created_at', today())
                ->whereIn('client_site_id', $assignments->pluck('id'))
                ->count(),
        ];

        return Inertia::render('Supervisor/Profile', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar_url' => $user->avatar_path ? asset('storage/' . ltrim($user->avatar_path, '/')) : null,
                'role' => $isSergeant ? 'sergeant' : 'supervisor',
                'employee_id' => $user->employee_id,
                'department' => $user->department,
                'created_at' => $user->created_at->toISOString(),
            ],
            'incentives' => [
                'current' => $currentIncentive ? [
                    'id' => $currentIncentive->id,
                    'month' => $currentIncentive->month,
                    'base_amount' => $currentIncentive->base_amount,
                    'penalties' => $currentIncentive->penalties,
                    'final_amount' => $currentIncentive->final_amount,
                    'status' => $currentIncentive->status,
                    'unresolved_downs' => $currentIncentive->unresolved_downs ?? 0,
                ] : null,
                'history' => $incentiveHistory,
                'ytd_total' => $ytdTotal,
            ],
            'assignments' => $assignments,
            'stats' => $stats,
            'isSergeant' => $isSergeant,
        ]);
    }
}
