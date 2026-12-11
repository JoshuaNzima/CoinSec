<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use App\Models\Task;
use App\Services\RoleContext;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $roleContext = app(RoleContext::class);
        $toasts = $request->session()->get('toasts', []);
        if (!is_array($toasts)) {
            $toasts = [];
        }
        $toasts = array_values(array_filter($toasts, function ($t) {
            return is_array($t) && isset($t['message']);
        }));

        $legacy = [];
        $s = $request->session()->get('success');
        $e = $request->session()->get('error');
        $i = $request->session()->get('info');
        $w = $request->session()->get('warning');
        if ($s) { $legacy[] = ['type' => 'success', 'message' => $s]; }
        if ($e) { $legacy[] = ['type' => 'error', 'message' => $e]; }
        if ($i) { $legacy[] = ['type' => 'info', 'message' => $i]; }
        if ($w) { $legacy[] = ['type' => 'warning', 'message' => $w]; }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone ?? null,
                    'employee_id' => $user->employee_id,
                    'avatar_url' => method_exists($user, 'getAttribute') && $user->getAttribute('avatar_path')
                        ? asset('storage/' . ltrim($user->getAttribute('avatar_path'), '/'))
                        : null,
                    'roles' => $user->getRoleNames()->toArray(),
                    'permissions' => $user->getAllPermissions()->pluck('name')->toArray(),
                    'can' => [
                        'guards.view' => $user->can('guards.view'),
                        'attendance.manage' => $user->can('attendance.manage'),
                        'reports.view' => $user->can('reports.view'),
                        'admin.users.manage' => $user->can('admin.users.manage'),
                    ],
                ] : null,
            ],
            'roleContext' => $user ? [
                'required' => $roleContext->requiresSelection($user),
                'activeRole' => $roleContext->activeRole($user)?->name,
                'roles' => $user->getRoleNames()->all(),
                'availableRoles' => $roleContext->requiresSelection($user)
                    ? $roleContext->assignedRoleNames($user)->values()->all()
                    : [],
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'toasts' => array_merge($toasts, $legacy),
            'modules' => \App\Models\Core\Module::orderBy('sort_order')->get(),
            'weeklyTasks' => fn () => $user ? Task::with(['assignedTo:id,name'])
                ->where('assigned_to', $user->id)
                ->whereIn('status', ['pending', 'in_progress'])
                ->where(function ($q) {
                    $q->whereNull('due_date')
                      ->orWhere('due_date', '>=', now()->startOfWeek()->toDateString())
                      ->orWhere('due_date', '<', now()->toDateString()); // Include overdue
                })
                ->orderBy('priority', 'desc')
                ->orderBy('due_date')
                ->limit(10)
                ->get() : [],
            'isExecutiveAssistant' => fn () => $user ? $user->hasRole('executive_assistant') : false,
            'activeAssistant' => fn () => \App\Models\AiAssistantSetting::getActiveAssistant(),
            'assistants' => fn () => \App\Models\AiAssistantSetting::getEnabledAssistants(),
            'appName' => env('APP_NAME', 'CoinSec'),
            // The current Terms of Use version, shared site-wide so the
            // first-visit consent popup can tell when the terms have changed
            // and re-prompt. Lazy and cached: the value is a single control-room
            // setting, and re-prompting within the cache window is acceptable.
            'termsVersion' => fn () => \Illuminate\Support\Facades\Cache::remember(
                'public.terms.version',
                now()->addMinutes(30),
                fn () => app(\App\Services\Terms\TermsContent::class)->resolve()['version'],
            ),
        ];
    }
}
