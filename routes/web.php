<?php

use App\Http\Controllers\AiWidgetAssetController;
use App\Http\Controllers\InstallController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\CounterController;
use App\Http\Controllers\SuperAdmin\SystemController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/robots.txt', function () {
    $content = "User-agent: *\nDisallow:\n\n";
    $content .= "Sitemap: https://coinsecuritymw.com/sitemap.xml\n";
    $content .= "Content-Signal: search=yes, ai-train=no\n";

    return response($content, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
})->name('public.robots');

Route::get('/sitemap.xml', function () {
    $urls = [
        '/' => ['weekly', ['resources/js/Pages/Public/Home.tsx', 'resources/js/Layouts/PublicLayout.tsx']],
        '/about' => ['monthly', ['resources/js/Pages/Public/About.tsx']],
        '/services' => ['weekly', ['resources/js/Pages/Public/Services/Index.tsx']],
        '/services/security-guards' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/services/cctv-surveillance' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/services/mobile-patrol' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/services/event-security' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/services/risk-consulting' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/services/integrated-systems' => ['monthly', ['resources/js/Pages/Public/Services/Service.tsx']],
        '/careers' => ['weekly', ['resources/js/Pages/Public/Careers.tsx']],
        '/privacy' => ['yearly', ['resources/js/Pages/Public/Privacy.tsx']],
        '/terms' => ['yearly', ['resources/js/Pages/Public/Terms.tsx', 'app/Services/Terms/TermsContent.php']],
        '/policies' => ['monthly', ['resources/js/Pages/Public/Policies/Index.tsx']],
        '/help' => ['weekly', ['resources/js/Pages/Help/Index.tsx', 'app/Http/Controllers/HelpController.php']],
    ];

    $xml = '<?xml version="1.0" encoding="UTF-8"?>';
    $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    foreach ($urls as $path => [$frequency, $sourceFiles]) {
        $lastModified = max(array_map(
            static fn (string $sourceFile): int => filemtime(base_path($sourceFile)),
            $sourceFiles,
        ));
        $xml .= '<url>';
        $xml .= '<loc>' . e('https://coinsecuritymw.com' . $path) . '</loc>';
        $xml .= '<lastmod>' . gmdate(DATE_ATOM, $lastModified) . '</lastmod>';
        $xml .= '<changefreq>' . $frequency . '</changefreq>';
        $xml .= '</url>';
    }
    $xml .= '</urlset>';

    return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
})->name('public.sitemap');

Route::get('/llms.txt', function () {
    $content = "# Coin Security\n\n";
    $content .= "> Coin Security provides professional security guards, CCTV surveillance, mobile patrol, event security, risk consulting and integrated security systems across Malawi.\n\n";
    $content .= "## Key pages\n\n";
    $content .= "- [Home](https://coinsecuritymw.com/)\n";
    $content .= "- [About](https://coinsecuritymw.com/about)\n";
    $content .= "- [Services](https://coinsecuritymw.com/services)\n";
    $content .= "- [Contact](https://coinsecuritymw.com/#intake)\n";
    $content .= "- [Careers](https://coinsecuritymw.com/careers)\n";
    $content .= "- [Privacy Policy](https://coinsecuritymw.com/privacy)\n";
    $content .= "- [Terms of Use](https://coinsecuritymw.com/terms)\n";
    $content .= "- [Policies](https://coinsecuritymw.com/policies)\n";
    $content .= "- [Help](https://coinsecuritymw.com/help)\n\n";
    $content .= "## Contact\n\n";
    $content .= "- Phone: +265 999 611 711\n";
    $content .= "- Email: info@coinsecuritymw.com\n";
    $content .= "- Address: Area 47/4, Viphya street, Lilongwe, Malawi\n";

    return response($content, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
})->name('public.llms');

Route::get('/.well-known/mcp/server-card.json', function () {
    return response()->json([
        'name' => 'Coin Security Website',
        'version' => '1.0.0',
        'endpoint' => 'https://coinsecuritymw.com/ai-agent/app/chat',
        'serverInfo' => [
            'name' => 'Coin Security Website',
            'version' => '1.0.0',
        ],
        'capabilities' => [
            'chat' => [
                'method' => 'POST',
                'endpoint' => 'https://coinsecuritymw.com/ai-agent/app/chat',
                'input' => ['message', 'conversation_id'],
            ],
            'publicIntake' => [
                'method' => 'POST',
                'endpoint' => 'https://coinsecuritymw.com/intake',
                'input' => ['type', 'name', 'email', 'phone', 'location', 'title', 'description', 'attachments'],
            ],
            'webmcp' => [
                'tools' => [
                    'coin_security_get_quote' => [
                        'description' => 'Get Coin Security contact and service information for a security quote.',
                        'inputSchema' => [
                            'type' => 'object',
                            'properties' => [
                                'service' => ['type' => 'string', 'description' => 'Security service of interest'],
                            ],
                            'additionalProperties' => false,
                        ],
                    ],
                ],
            ],
        ],
    ]);
})->name('public.mcp-server-card');

// Installer routes
Route::middleware('web')->group(function () {
    Route::get('/install', [InstallController::class, 'welcome'])->name('install.welcome');
    Route::post('/install/check', [InstallController::class, 'check'])->name('install.check');
    Route::post('/install/config', [InstallController::class, 'configure'])->name('install.configure');
});

// Public landing page for guests (redirects authenticated users to dashboard)
Route::get('/', [\App\Http\Controllers\Public\LandingController::class, 'index'])->name('public.home');

// Public pages - contact form is now consolidated on the home page
Route::get('/contact', function () {
    return redirect()->route('public.home', ['#intake']);
})->name('public.contact');
Route::post('/contact', [\App\Http\Controllers\Public\ContactController::class, 'store'])->name('public.contact.store');
Route::get('/services', [\App\Http\Controllers\Public\PageController::class, 'services'])->name('public.services');
Route::get('/services/{slug}', [\App\Http\Controllers\Public\PageController::class, 'service'])->name('public.services.show');
Route::get('/about', [\App\Http\Controllers\Public\PageController::class, 'about'])->name('public.about');
Route::get('/careers', [\App\Http\Controllers\Public\PageController::class, 'careers'])->name('public.careers');
// Public apply endpoint for a specific job posting
Route::post('/careers/{jobPosting}/apply', [\App\Http\Controllers\Public\JobApplicationController::class, 'store'])
    ->middleware('throttle:6,1')
    ->name('public.careers.apply');
Route::get('/privacy', [\App\Http\Controllers\Public\PageController::class, 'privacy'])->name('public.privacy');
Route::get('/terms', [\App\Http\Controllers\Public\PageController::class, 'terms'])->name('public.terms');
// Public policies (guest)
Route::get('/policies', [\App\Http\Controllers\Public\PolicyController::class, 'index'])->name('public.policies.index');
Route::get('/policies/{slug}', [\App\Http\Controllers\Public\PolicyController::class, 'show'])->name('public.policies.show');

// Guest routes
Route::middleware('guest')->group(function () {
    Route::get('register', [\App\Http\Controllers\Auth\RegisteredUserController::class, 'create'])->name('register');
    Route::post('register', [\App\Http\Controllers\Auth\RegisteredUserController::class, 'store']);

    Route::get('login', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('login', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'store']);

    // Password reset
    Route::get('forgot-password', [\App\Http\Controllers\Auth\PasswordResetLinkController::class, 'create'])->name('password.request');
    Route::post('forgot-password', [\App\Http\Controllers\Auth\PasswordResetLinkController::class, 'store'])->name('password.email');
    Route::get('reset-password/{token}', [\App\Http\Controllers\Auth\NewPasswordController::class, 'create'])->name('password.reset');
    Route::post('reset-password', [\App\Http\Controllers\Auth\NewPasswordController::class, 'store'])->name('password.store');
});

// Public intake endpoint (rate-limited)
Route::post('/intake', [\App\Http\Controllers\PublicIntakeController::class, 'store'])
    ->middleware('throttle:6,1')
    ->name('public.intake.store');

// Authenticated routes
Route::middleware('auth')->group(function () {
    Route::post('logout', [\App\Http\Controllers\Auth\AuthenticatedSessionController::class, 'destroy'])->name('logout');
    Route::get('/role-context', [\App\Http\Controllers\RoleContextController::class, 'create'])
        ->name('role-context.choose');
    Route::post('/role-context', [\App\Http\Controllers\RoleContextController::class, 'switch'])
        ->name('role-context.switch');

    Route::get('verify-email', \App\Http\Controllers\Auth\EmailVerificationPromptController::class)
        ->name('verification.notice');

    Route::get('verify-email/{id}/{hash}', \App\Http\Controllers\Auth\VerifyEmailController::class)
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');

    Route::post('email/verification-notification', [\App\Http\Controllers\Auth\EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('verification.send');

    Route::get('confirm-password', [\App\Http\Controllers\Auth\ConfirmablePasswordController::class, 'show'])
        ->name('password.confirm');

    Route::post('confirm-password', [\App\Http\Controllers\Auth\ConfirmablePasswordController::class, 'store']);

    Route::put('password', [\App\Http\Controllers\Auth\PasswordController::class, 'update'])->name('password.update');

    // Notifications API
    Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount'])->name('notifications.unread');
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.readAll');
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');

    // Push Subscriptions API
    Route::get('/push/vapid-key', [\App\Http\Controllers\PushSubscriptionController::class, 'vapidPublicKey'])->name('push.vapid');
    Route::get('/push/subscriptions', [\App\Http\Controllers\PushSubscriptionController::class, 'index'])->name('push.index');
    Route::post('/push/subscribe', [\App\Http\Controllers\PushSubscriptionController::class, 'store'])->name('push.subscribe');
    Route::post('/push/unsubscribe', [\App\Http\Controllers\PushSubscriptionController::class, 'destroy'])->name('push.unsubscribe');
    Route::post('/push/test', [\App\Http\Controllers\PushSubscriptionController::class, 'test'])->name('push.test');

    // Lightweight counters API for sidebar badges
    Route::get('/counters', [CounterController::class, 'index'])->name('counters.index');

    // Dashboard Tutorials API
    Route::get('/tutorials/{dashboard}', [\App\Http\Controllers\DashboardTutorialController::class, 'index'])->name('tutorials.index');
    Route::post('/tutorials', [\App\Http\Controllers\DashboardTutorialController::class, 'store'])->name('tutorials.store');
    Route::get('/tutorials/{tutorial}', [\App\Http\Controllers\DashboardTutorialController::class, 'show'])->name('tutorials.show');
    Route::put('/tutorials/{tutorial}', [\App\Http\Controllers\DashboardTutorialController::class, 'update'])->name('tutorials.update');
    Route::post('/tutorials/{tutorial}', [\App\Http\Controllers\DashboardTutorialController::class, 'update'])->name('tutorials.update.post');
    Route::delete('/tutorials/{tutorial}', [\App\Http\Controllers\DashboardTutorialController::class, 'destroy'])->name('tutorials.destroy');

    // Keep the former endpoint as an alias while using the package agent handler.
    Route::post('/ai-agent/app-assistant/chat', [\LaravelAIAgent\Http\Controllers\ChatController::class, 'agentChat'])
        ->name('ai-agent.app-assistant.chat')
        ->defaults('agent', 'app')
        ->middleware(\App\Http\Middleware\AssistantSupportMiddleware::class);

    // Agent Chat Management (super_admin, control_room_operator, admin)
    // NOTE: The AI chatbot UI now uses laravel-ai-agent widget endpoints (/ai-agent/*).
    // We keep agent chat transfer/resolve routes for human handoff.
    Route::prefix('agent/chats')->name('agent.chats.')->group(function () {
        Route::get('/pending', [\App\Http\Controllers\ChatController::class, 'pendingTransfers'])->name('pending');
        Route::get('/active', [\App\Http\Controllers\ChatController::class, 'agentChats'])->name('active');
        Route::get('/conversation/{conversationId}', [\App\Http\Controllers\ChatController::class, 'assistantStatus'])->name('conversation');
        Route::post('/accept', [\App\Http\Controllers\ChatController::class, 'acceptTransfer'])->name('accept');
        Route::post('/reject', [\App\Http\Controllers\ChatController::class, 'rejectTransfer'])->name('reject');
        Route::post('/respond', [\App\Http\Controllers\ChatController::class, 'agentRespond'])->name('respond');
        Route::post('/resolve', [\App\Http\Controllers\ChatController::class, 'resolveChat'])->name('resolve');
    });
});

Route::get('/ai-agent/widget.js', AiWidgetAssetController::class)
    ->middleware('web')
    ->name('ai-agent.widget.asset');

// Old AI assistant endpoints (POST /ai/chat, POST /ai/transfer, GET /ai/history) removed.
// The app now uses laravel-ai-agent widget routes under /ai-agent/*.

// Help Center (public)
Route::get('/help', [\App\Http\Controllers\HelpController::class, 'index'])->name('help.index');
Route::get('/help/search', [\App\Http\Controllers\HelpController::class, 'search'])->name('help.search');
Route::get('/help/{slug}', [\App\Http\Controllers\HelpController::class, 'show'])->name('help.show');
Route::middleware(['auth', 'role:super_admin'])->prefix('superadmin')->name('superadmin.')->group(function () {
    Route::get('/dashboard', [\App\Http\Controllers\SuperAdmin\DashboardController::class, 'index'])->name('dashboard');
    Route::get('/me', [\App\Http\Controllers\SuperAdmin\ProfileController::class, 'index'])->name('profile');
    Route::post('/modules/{module}/toggle', [\App\Http\Controllers\SuperAdmin\DashboardController::class, 'toggleModule'])->name('modules.toggle');
    Route::post('/cache/clear', [\App\Http\Controllers\SuperAdmin\DashboardController::class, 'clearCache'])->name('cache.clear');
    Route::post('/maintenance/enable', [\App\Http\Controllers\SuperAdmin\DashboardController::class, 'enableMaintenance'])->name('maintenance.enable');
    Route::post('/maintenance/disable', [\App\Http\Controllers\SuperAdmin\DashboardController::class, 'disableMaintenance'])->name('maintenance.disable');
	Route::post('/settings/attendance/methods', [\App\Http\Controllers\SuperAdmin\AttendanceSettingsController::class, 'update'])->name('attendance.methods.update');
    Route::put('/settings/operations', [\App\Http\Controllers\SuperAdmin\AttendanceSettingsController::class, 'updateOperational'])->name('settings.operations.update');
    
    // QR Code Generation (SuperAdmin)
    Route::get('/qr-codes', [\App\Http\Controllers\SupervisorQRCodesController::class, 'index'])->name('qr-codes');
    Route::get('/qr-codes/download-bulk', [\App\Http\Controllers\SupervisorQRCodesController::class, 'downloadBulk'])->name('qr-codes.download-bulk');
    Route::get('/qr-codes/download-saved', [\App\Http\Controllers\SupervisorQRCodesController::class, 'downloadSaved'])->name('qr-codes.download-saved');
    Route::get('/qr-codes/list-saved', [\App\Http\Controllers\SupervisorQRCodesController::class, 'listSaved'])->name('qr-codes.list-saved');
    
    // Module Management
    Route::get('/modules', fn() => Inertia::render('SuperAdmin/Modules'))->name('modules');
    Route::get('/modules/{category}', fn($category) => Inertia::render('SuperAdmin/Modules', ['category' => $category]))->name('modules.category');
    // Module Index Pages
    Route::get('/finance', fn() => Inertia::render('SuperAdmin/Finance/Index'))->name('finance.index');
    Route::get('/finance/manage', fn() => Inertia::render('SuperAdmin/Finance/Manage'))->name('finance.manage');
    Route::get('/hr', fn() => Inertia::render('SuperAdmin/HR/Index'))->name('hr.index');
    Route::get('/hr/manage', fn() => Inertia::render('SuperAdmin/HR/Manage'))->name('hr.manage');
    Route::get('/clients', fn() => Inertia::render('SuperAdmin/Clients/Index'))->name('clients.index');
    Route::get('/clients/manage', function () {
        $perPage = (int) request('per_page', 20);
        $clients = \App\Models\Client::withCount(['sites', 'services'])
            ->when(request('search'), function ($q, $search) {
                $q->where('name', 'like', "%{$search}%");
            })
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
        $services = \App\Models\Service::where('active', true)->orderBy('name')->get(['id','name','monthly_price']);
        $zones = \App\Models\Zone::orderBy('name')->get(['id','name']);
        return Inertia::render('SuperAdmin/Clients/Manage', [
            'clients' => $clients,
            'filters' => array_merge(request()->only(['search']), ['per_page' => $perPage]),
            'services' => $services,
            'zones' => $zones,
        ]);
    })->name('clients.manage');
    Route::get('/control-room', fn() => Inertia::render('SuperAdmin/ControlRoom/Index'))->name('control-room.index');
    Route::get('/control-room/manage', fn() => Inertia::render('SuperAdmin/ControlRoom/Manage'))->name('control-room.manage');
    Route::get('/assets', fn() => Inertia::render('SuperAdmin/Assets/Index'))->name('assets.index');
    Route::get('/assets/manage', fn() => Inertia::render('SuperAdmin/Assets/Manage'))->name('assets.manage');
    Route::get('/reports', fn() => Inertia::render('SuperAdmin/Reports/Index'))->name('reports.index');
    Route::get('/reports/manage', fn() => Inertia::render('SuperAdmin/Reports/Manage'))->name('reports.manage');
    
    // Legacy user-management URL; the shared directory lives under /admin/users.
    Route::get('/users', fn (\Illuminate\Http\Request $request) => redirect()->route(
        'admin.users.index',
        $request->query(),
    ))->name('users');

    // Guards Management (SuperAdmin UI)
    Route::get('/guards', function () {
        $requestedPerPage = filter_var(request('per_page', 20), FILTER_VALIDATE_INT);
        $perPage = $requestedPerPage === false ? 20 : max(1, min($requestedPerPage, 100));
        $requestedSort = request('sort');
        $sort = is_string($requestedSort) && in_array($requestedSort, ['name','employee_id','status','supervisor_id'], true)
            ? $requestedSort
            : 'name';
        $dir = request('dir') === 'desc' ? 'desc' : 'asc';
        $view = request('view') === 'inactive' ? 'inactive' : 'active';
        $activeStatuses = ['active', 'on_leave', 'training'];
        $inactiveStatuses = ['inactive', 'suspended', 'dismissed', 'absconded', 'resigned', 'retired'];
        $requestedSearch = request('search');
        $search = is_string($requestedSearch) ? trim($requestedSearch) : '';
        $requestedStatus = request('status');
        $status = is_string($requestedStatus) && in_array($requestedStatus, $activeStatuses, true)
            ? $requestedStatus
            : null;
        $requestedProfileStatus = request('profile_status');
        $profileStatus = is_string($requestedProfileStatus) && in_array($requestedProfileStatus, ['complete', 'incomplete'], true)
            ? $requestedProfileStatus
            : null;
        $requestedZoneId = request('zone_id');
        $zoneId = is_scalar($requestedZoneId) && ctype_digit((string) $requestedZoneId)
            ? (string) $requestedZoneId
            : null;
        $requestedSupervisorId = request('supervisor_id');
        $supervisorId = $requestedSupervisorId === 'unassigned'
            ? 'unassigned'
            : (is_scalar($requestedSupervisorId) && ctype_digit((string) $requestedSupervisorId)
                ? (string) $requestedSupervisorId
                : null);
        $filters = array_merge(request()->only([
            'search', 'status', 'profile_status', 'zone_id', 'supervisor_id', 'sort', 'dir', 'per_page', 'view',
        ]), [
            'search' => $search,
            'status' => $status,
            'profile_status' => $profileStatus,
            'zone_id' => $zoneId,
            'supervisor_id' => $supervisorId,
            'sort' => $sort,
            'dir' => $dir,
            'per_page' => $perPage,
            'view' => $view,
        ]);

        // Build base query
        $baseQuery = \App\Models\Guards\Guard::with([
            'supervisor',
            'zone',
            'grade',
            'currentAssignmentRelation.clientSite.client',
        ])
            ->where('employee_role', 'guard')
            ->when($search, function($q, $search) {
                $q->where(function($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->profileStatus($profileStatus)
            ->when($zoneId, function($q, $zoneId) {
                $q->where('zone_id', $zoneId);
            })
            ->when($supervisorId, function($q, $supervisorId) {
                if ($supervisorId === 'unassigned') {
                    $q->whereNull('supervisor_id');
                } else {
                    $q->where('supervisor_id', $supervisorId);
                }
            });

        // Fetch supervisors and zones early (needed by both views)
        $supervisors = \App\Models\User::where('status', 'active')
            ->whereHas('roles', function ($q) {
                $q->whereIn('name', ['supervisor', 'sergeant', 'zone_commander'])
                  ->where('guard_name', 'web');
            })
            ->orderBy('name')
            ->get(['id','name']);

        $zones = \App\Models\Zone::orderBy('name')->get(['id','name']);

        // Calculate stats for ALL guards (not just paginated)
        $statsQuery = \App\Models\Guards\Guard::query()
            ->where('employee_role', 'guard')
            ->when($search, function($q, $search) {
                $q->where(function($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->profileStatus($profileStatus)
            ->when($zoneId, function($q, $zoneId) {
                $q->where('zone_id', $zoneId);
            })
            ->when($supervisorId, function($q, $supervisorId) {
                if ($supervisorId === 'unassigned') {
                    $q->whereNull('supervisor_id');
                } else {
                    $q->where('supervisor_id', $supervisorId);
                }
            });

        $stats = [
            'total' => $statsQuery->count(),
            'active' => (clone $statsQuery)->whereIn('status', $activeStatuses)->count(),
            'inactive' => (clone $statsQuery)->whereIn('status', $inactiveStatuses)->count(),
            'assigned' => (clone $statsQuery)->whereIn('status', $activeStatuses)->whereHas('assignments', fn($q) => $q->where('is_active', true))->count(),
            'incomplete' => (clone $statsQuery)->where(function ($q) {
                $q->whereNull('id_number')->orWhere('id_number', '')
                  ->orWhereNull('emergency_contact_name')->orWhere('emergency_contact_name', '')
                  ->orWhereNull('emergency_contact_phone')->orWhere('emergency_contact_phone', '');
            })->count(),
        ];
        $stats['on_duty'] = \App\Models\Guards\Attendance::whereDate('date', today())
            ->attended()
            ->whereIn('guard_id', (clone $statsQuery)->whereIn('status', $activeStatuses)->select('id'))
            ->distinct('guard_id')
            ->count('guard_id');
        $stats['off_duty'] = max(0, $stats['active'] - $stats['on_duty']);

        $sharedOptions = [
            'sites' => \App\Models\Guards\ClientSite::query()
                ->where('status', 'active')
                ->with('client:id,name')
                ->orderBy('name')
                ->get()
                ->map(fn ($site) => [
                    'id' => $site->id,
                    'name' => $site->name,
                    'client_name' => $site->client?->name ?? 'Unknown',
                    'full_name' => ($site->client?->name ?? 'Unknown').' - '.$site->name,
                ]),
            'clients' => \App\Models\Guards\Client::orderBy('name')->get(['id', 'name']),
            'grades' => \App\Models\Guards\GuardGrade::orderBy('name')->get(['id', 'code', 'name']),
            'payrollGroups' => \App\Support\Finance\PayrollGroups::definitions(),
            'canManagePayrollGroup' => true,
            'canPromoteGuards' => true,
            'canUnassignSupervisor' => true,
            'canManageAttendance' => false,
        ];

        if ($view === 'inactive') {
            // Fetch only inactive guards
            $guards = (clone $baseQuery)
                ->whereIn('status', $inactiveStatuses)
                ->orderBy($sort, $dir)
                ->paginate($perPage)
                ->withQueryString();

            $guards->getCollection()->transform(fn ($guard) => [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'email' => $guard->email,
                'phone' => $guard->phone,
                'status' => $guard->status,
                'guard_type' => $guard->guard_type,
                'position_paygroup' => $guard->position_paygroup,
                'is_profile_complete' => (bool) $guard->is_profile_complete,
                'supervisor' => $guard->supervisor?->only(['id', 'name']),
                'zone' => $guard->zone?->only(['id', 'name']),
                'grade' => $guard->grade?->only(['id', 'code', 'name']),
                'active_assignment' => $guard->currentAssignmentRelation?->clientSite ? [
                    'site_id' => $guard->currentAssignmentRelation->clientSite->id,
                    'site_name' => $guard->currentAssignmentRelation->clientSite->name,
                    'client_name' => $guard->currentAssignmentRelation->clientSite->client?->name,
                ] : null,
            ]);

            return Inertia::render('Guards/Index', [
                'mode' => 'admin',
                'guards' => $guards,
                'filters' => $filters,
                'supervisors' => $supervisors,
                'zones' => $zones,
                'stats' => $stats,
                ...$sharedOptions,
            ]);
        }

        // Default: fetch active guards
        $guards = (clone $baseQuery)
            ->whereIn('status', $activeStatuses)
            ->when($status, function($q) use ($status) {
                $q->where('status', $status);
            })
            ->orderBy($sort, $dir)
            ->paginate($perPage)
            ->withQueryString();

        $guards->getCollection()->transform(fn ($guard) => [
            'id' => $guard->id,
            'name' => $guard->name,
            'employee_id' => $guard->employee_id,
            'email' => $guard->email,
            'phone' => $guard->phone,
            'status' => $guard->status,
            'guard_type' => $guard->guard_type,
            'position_paygroup' => $guard->position_paygroup,
            'is_profile_complete' => (bool) $guard->is_profile_complete,
            'supervisor' => $guard->supervisor?->only(['id', 'name']),
            'zone' => $guard->zone?->only(['id', 'name']),
            'grade' => $guard->grade?->only(['id', 'code', 'name']),
            'active_assignment' => $guard->currentAssignmentRelation?->clientSite ? [
                'site_id' => $guard->currentAssignmentRelation->clientSite->id,
                'site_name' => $guard->currentAssignmentRelation->clientSite->name,
                'client_name' => $guard->currentAssignmentRelation->clientSite->client?->name,
            ] : null,
        ]);

        return Inertia::render('Guards/Index', [
            'mode' => 'admin',
            'guards' => $guards,
            'filters' => $filters,
            'supervisors' => $supervisors,
            'zones' => $zones,
            'stats' => $stats,
            ...$sharedOptions,
        ]);
    })->name('guards');

    // SuperAdmin Guard bulk import routes
    Route::get('/guards/bulk-import-template', [\App\Http\Controllers\Admin\GuardController::class, 'bulkImportTemplate'])->name('guards.bulk-import-template');
    Route::post('/guards/bulk-import', [\App\Http\Controllers\Admin\GuardController::class, 'bulkImport'])->name('guards.bulk-import');

    // SuperAdmin sites JSON endpoint for guard assignment
    Route::get('/sites/json', [\App\Http\Controllers\Admin\ClientController::class, 'sitesJson'])->name('sites.json');

    // Drivers Management (subset of Guards with employee_role=driver)
    Route::get('/drivers', function () {
        $perPage = (int) request('per_page', 20);
        $sort = in_array(request('sort'), ['name','employee_id','status','supervisor_id']) ? request('sort') : 'name';
        $dir = request('dir') === 'desc' ? 'desc' : 'asc';
        $guards = \App\Models\Guards\Guard::with('supervisor')
            ->where('employee_role', 'driver')
            ->when(request('search'), function($q, $search) {
                $q->where(function($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when(request('status'), function($q, $status) {
                $q->where('status', $status);
            })
            ->when(request('zone_id'), function($q, $zoneId) {
                $q->where('zone_id', $zoneId);
            })
            ->orderBy($sort, $dir)
            ->paginate($perPage)
            ->withQueryString();
        $supervisors = \App\Models\User::where('status', 'active')
            ->whereHas('roles', function ($q) {
                $q->whereIn('name', ['supervisor', 'sergeant', 'zone_commander'])
                  ->where('guard_name', 'web');
            })
            ->orderBy('name')
            ->get(['id','name']);
        $grades = \App\Models\Guards\GuardGrade::orderBy('name')->get(['id','code','name']);
        $zones = \App\Models\Zone::orderBy('name')->get(['id','name']);
        return Inertia::render('SuperAdmin/Drivers', [
            'guards' => $guards,
            'filters' => request()->only(['search','status','zone_id','sort','dir','per_page']),
            'supervisors' => $supervisors,
            'grades' => $grades,
            'zones' => $zones,
        ]);
    })->name('drivers');
    
    // System Settings
    Route::get('/settings', [\App\Http\Controllers\Admin\SettingController::class, 'superIndex'])->name('settings');
    Route::get('/security', fn() => Inertia::render('SuperAdmin/Security'))->name('security');
    Route::get('/backup', fn() => Inertia::render('SuperAdmin/Backup'))->name('backup');
    
    // System Monitoring
    Route::get('/logs', [SystemController::class, 'logsIndex'])->name('logs');
    Route::get('/logs/data', [SystemController::class, 'logsData'])->name('logs.data');
    Route::get('/logs/download', [SystemController::class, 'logsDownload'])->name('logs.download');
    Route::get('/audit', [SystemController::class, 'auditIndex'])->name('audit');
    Route::get('/audit/data', [SystemController::class, 'auditData'])->name('audit.data');
    Route::get('/maintenance', [SystemController::class, 'maintenanceIndex'])->name('maintenance');
    Route::get('/cache', fn() => Inertia::render('SuperAdmin/Cache'))->name('cache');
    
        Route::get('/roles', [App\Http\Controllers\SuperAdmin\RoleController::class, 'index'])->name('roles.index');
        Route::post('/roles', [App\Http\Controllers\SuperAdmin\RoleController::class, 'storeRole'])->name('roles.store');
        Route::put('/roles/{role}', [App\Http\Controllers\SuperAdmin\RoleController::class, 'updateRole'])->name('roles.update');
        Route::delete('/roles/{role}', [App\Http\Controllers\SuperAdmin\RoleController::class, 'deleteRole'])->name('roles.delete');
    
        Route::post('/permissions', [App\Http\Controllers\SuperAdmin\RoleController::class, 'storePermission'])->name('permissions.store');
        Route::delete('/permissions/{permission}', [App\Http\Controllers\SuperAdmin\RoleController::class, 'deletePermission'])->name('permissions.delete');
    
        Route::post('/roles/{role}/toggle-permission', [App\Http\Controllers\SuperAdmin\RoleController::class, 'togglePermission'])->name('roles.togglePermission');
        Route::post('/roles/{role}/assign-user', [App\Http\Controllers\SuperAdmin\RoleController::class, 'assignUser'])->name('roles.assignUser');
        Route::post('/roles/{role}/remove-user', [App\Http\Controllers\SuperAdmin\RoleController::class, 'removeUser'])->name('roles.removeUser');

    // Backups
    Route::post('/backup/run', [SystemController::class, 'backupRun'])->name('backup.run');
    Route::get('/backups', [SystemController::class, 'backupsList'])->name('backups.list');
    Route::get('/backups/{file}/download', [SystemController::class, 'backupDownload'])->name('backups.download');

    // Security Center
    Route::get('/security/overview', [SystemController::class, 'securityOverview'])->name('security.overview');
    Route::post('/security/force-logout', [SystemController::class, 'securityForceLogout'])->name('security.force-logout');
    Route::post('/security/invalidate-remember-tokens', [SystemController::class, 'securityInvalidateRememberTokens'])->name('security.invalidate-remember-tokens');
    Route::post('/security/clear-password-reset-tokens', [SystemController::class, 'securityClearPasswordResetTokens'])->name('security.clear-password-reset-tokens');
    Route::post('/security/revoke-api-tokens', [SystemController::class, 'securityRevokeApiTokens'])->name('security.revoke-api-tokens');

    // AI Settings
    Route::get('/ai-settings', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'index'])->name('ai-settings');
    Route::put('/ai-settings/{provider}', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'update'])->name('ai-settings.update');
    Route::post('/ai-settings/{provider}/enable', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'enable'])->name('ai-settings.enable');
    Route::post('/ai-settings/{provider}/disable', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'disable'])->name('ai-settings.disable');
    Route::post('/ai-settings/{provider}/test', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'test'])->name('ai-settings.test');
    Route::get('/ai-settings/{provider}/models', [\App\Http\Controllers\SuperAdmin\AiSettingsController::class, 'models'])->name('ai-settings.models');

});

// Include all module routes
foreach (glob(__DIR__ . '/modules/*.php') as $routeFile) {
    require $routeFile;
}

Route::middleware(['auth'])->group(function () {

    Route::get('/dashboard', function() {
        $user = \Illuminate\Support\Facades\Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }
        // Map dashboards using Spatie roles directly for accuracy
        if ($user->hasRole('super_admin')) {
            return redirect()->route('superadmin.dashboard');
        }
        if ($user->hasRole('admin')) {
            return redirect()->route('admin.dashboard');
        }
        if ($user->hasRole('operations_manager')) {
            return redirect()->route('operations.dashboard');
        }
        if ($user->hasRole('operations_officer')) {
            return redirect()->route('operations.dashboard');
        }
        if ($user->hasRole('control_room_operator')) {
            return redirect()->route('control-room.dashboard');
        }
        if ($user->hasRole('zone_commander')) {
            return redirect()->route('zone.dashboard');
        }
        if ($user->hasAnyRole(['business_dev','business_development','bdo'])) {
            return redirect()->route('admin.business-dev');
        }
        if ($user->hasAnyRole(['marketing','marketing_officer','marketing_manager'])) {
            return redirect()->route('admin.marketing');
        }
        if ($user->hasAnyRole(['asset_manager','assets_manager'])) {
            return redirect()->route('assets.index');
        }
        if ($user->hasAnyRole(['supervisor','sergeant'])) {
            return redirect()->route('supervisor.dashboard');
        }
        if ($user->hasAnyRole(['hr','human_resources'])) {
            return redirect()->route('hr.dashboard');
        }
        if ($user->hasRole('hr_manager')) {
            return redirect()->route('hr.dashboard');
        }
        if ($user->hasRole('trainer')) {
            return redirect()->route('training.dashboard');
        }
        if ($user->hasRole('client')) {
            return redirect()->route('client.dashboard');
        }
        if ($user->hasRole('guard')) {
            return redirect()->route('guard.profile');
        }
        if ($user->hasAnyRole(['finance_officer','accountant','finance','accounting'])) {
            return redirect()->route('finance.dashboard');
        }
        if ($user->hasAnyRole(['executive_assistant','receptionist','personal_assistant'])) {
            return redirect()->route('front-office.dashboard');
        }
        abort(403, 'Unauthorized. No dashboard is configured for your role.');
    
    })->name('dashboard');

    // Infractions routes - accessible by admin, zone commander, and supervisor
    Route::resource('infractions', \App\Http\Controllers\Guards\InfractionController::class)->except(['edit', 'update', 'destroy']);
    Route::get('infractions/{infraction}/review', [\App\Http\Controllers\Guards\InfractionController::class, 'review'])->name('infractions.review');
    Route::put('infractions/{infraction}/status', [\App\Http\Controllers\Guards\InfractionController::class, 'updateStatus'])->name('infractions.update-status');

    // Zone Commander routes
    Route::middleware(['role:zone_commander'])->prefix('zone')->name('zone.')->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\ZoneCommander\DashboardController::class, 'index'])
            ->middleware('permission:zone.view.dashboard')
            ->name('dashboard');

        Route::get('/me', [\App\Http\Controllers\ZoneCommander\ProfileController::class, 'index'])->name('profile');

        // Dashboard Data Routes
        Route::get('/data/weekly-attendance', [\App\Http\Controllers\ZoneCommander\AttendanceDataController::class, 'weeklyAttendance'])
            ->middleware('permission:zone.view.dashboard')
            ->name('data.weekly-attendance');
        Route::get('/data/risk-distribution', [\App\Http\Controllers\ZoneCommander\AttendanceDataController::class, 'riskDistribution'])
            ->middleware('permission:zone.view.dashboard')
            ->name('data.risk-distribution');

        // Quick Actions
        // (The old zone reports/generate quick action was removed during Phase 4
        // consolidation: it targeted a controller method that no longer exists.
        // The unified Reports page (zone.reports.index) hosts the shared generator.)
        Route::get('/patrols/start', [\App\Http\Controllers\ZoneCommander\PatrolController::class, 'startPatrol'])
            ->middleware('permission:zone.patrols.scan')
            ->name('patrols.start');

        // Clients & Sites management
        Route::get('/clients', [\App\Http\Controllers\ZoneCommander\ClientsController::class, 'index'])
            ->middleware('permission:zone.view.clients')
            ->name('clients.index');
        Route::get('/sites', [\App\Http\Controllers\ZoneCommander\SiteController::class, 'index'])
            ->middleware('permission:zone.view.sites')
            ->name('sites.index');
        Route::get('/sites/json', [\App\Http\Controllers\ZoneCommander\SiteController::class, 'sitesJson'])
            ->middleware('permission:zone.view.sites')
            ->name('sites.json');

        // Guards & Supervisors
        Route::get('/guards', [\App\Http\Controllers\ZoneCommander\GuardController::class, 'index'])
            ->middleware('permission:zone.view.guards|guards.view')
            ->name('guards.index');
        Route::get('/guards/{guard}/json', [\App\Http\Controllers\ZoneCommander\GuardController::class, 'showJson'])
            ->whereNumber('guard')
            ->middleware('permission:zone.view.guards|guards.view')
            ->name('guards.json');
        Route::post('/guards/assign-site', [\App\Http\Controllers\ZoneCommander\GuardController::class, 'assignToSite'])
            ->middleware('permission:zone.view.guards|guards.view')
            ->name('guards.assign-site');
        Route::post('/guards/unassign-site', [\App\Http\Controllers\ZoneCommander\GuardController::class, 'unassignFromSite'])
            ->middleware('permission:zone.view.guards|guards.view')
            ->name('guards.unassign-site');
        Route::get('/supervisors', [\App\Http\Controllers\ZoneCommander\SupervisorController::class, 'index'])
            ->middleware('permission:zone.view.supervisors')
            ->name('supervisors.index');

        // Control-room scan tags viewer, zone-commander entry point.
        //
        // This sits inside the `name('zone.')` group above, so the name given
        // here COMPOSES with that prefix: `control-room.scan-tags` becomes
        // `zone.control-room.scan-tags` (and the URI becomes
        // `zone/control-room/scan-tags`). Do not write `zone.` into the name -
        // that would double it to `zone.zone.control-room.scan-tags` and break
        // the name for good.
        //
        // Every other role reaches the same page through the control-room
        // module, which owns `control-room.scan-tags.index` (canonical) and the
        // `control-room.scan-tags` legacy alias. The two files deliberately
        // register different names, because an identical name in both would
        // mean the last-loaded registration silently replaced the first.
        Route::get('/control-room/scan-tags', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'index'])
            ->middleware(['auth', 'permission:control-room.view'])
            ->name('control-room.scan-tags');

        // Patrols (checkpoint scans)
        Route::get('/patrols', [\App\Http\Controllers\ZoneCommander\PatrolController::class, 'index'])
            ->middleware('permission:zone.patrols.scan')
            ->name('patrols.index');
        Route::post('/patrols/scan', [\App\Http\Controllers\ZoneCommander\PatrolController::class, 'scan'])
            ->middleware('permission:zone.patrols.scan')
            ->name('patrols.scan');

        // Attendance fallback
        Route::get('/attendance', [\App\Http\Controllers\ZoneCommander\AttendanceController::class, 'index'])
            ->middleware('permission:zone.attendance.manage')
            ->name('attendance.index');
        Route::post('/attendance/check-in', [\App\Http\Controllers\ZoneCommander\AttendanceController::class, 'checkIn'])
            ->middleware('permission:zone.attendance.manage')
            ->name('attendance.check-in');
        Route::post('/attendance/check-out', [\App\Http\Controllers\ZoneCommander\AttendanceController::class, 'checkOut'])
            ->middleware('permission:zone.attendance.manage')
            ->name('attendance.check-out');
        Route::post('/attendance/mark-present', [\App\Http\Controllers\ZoneCommander\AttendanceController::class, 'markPresent'])
            ->middleware('permission:zone.attendance.manage')
            ->name('attendance.mark-present');
        Route::post('/attendance/mark-absent', [\App\Http\Controllers\ZoneCommander\AttendanceController::class, 'markAbsent'])
            ->middleware('permission:zone.attendance.manage')
            ->name('attendance.mark-absent');

        // Downs lifecycle
        Route::get('/downs', [\App\Http\Controllers\ZoneCommander\DownController::class, 'index'])
            ->middleware('permission:zone.downs.manage')
            ->name('downs.index');
        Route::post('/downs', [\App\Http\Controllers\ZoneCommander\DownController::class, 'store'])
            ->middleware('permission:zone.downs.manage')
            ->name('downs.store');
        Route::post('/downs/{down}/escalate', [\App\Http\Controllers\ZoneCommander\DownController::class, 'escalate'])
            ->middleware('permission:zone.downs.manage')
            ->name('downs.escalate');
        Route::post('/downs/{down}/resolve', [\App\Http\Controllers\ZoneCommander\DownController::class, 'resolve'])
            ->middleware('permission:zone.downs.manage')
            ->name('downs.resolve');

        // Reports
        Route::get('/reports', [\App\Http\Controllers\ZoneCommander\ReportController::class, 'index'])
            ->middleware('permission:zone.reports.view')
            ->name('reports.index');

        // Checkpoints management
        Route::get('/checkpoints', [\App\Http\Controllers\ZoneCommander\CheckpointController::class, 'index'])
            ->middleware('permission:zone.view.sites')
            ->name('checkpoints.index');
        Route::get('/checkpoints/{checkpoint}/qr', [\App\Http\Controllers\ZoneCommander\CheckpointController::class, 'qr'])
            ->middleware('permission:zone.view.sites')
            ->name('checkpoints.qr');
        Route::get('/checkpoints/{checkpoint}/qr-print', [\App\Http\Controllers\ZoneCommander\CheckpointController::class, 'qrPrint'])
            ->middleware('permission:zone.view.sites')
            ->name('checkpoints.qr-print');
        Route::get('/checkpoints/bulk-print', [\App\Http\Controllers\ZoneCommander\CheckpointController::class, 'bulkPrint'])
            ->middleware('permission:zone.view.sites')
            ->name('checkpoints.bulk-print');
        Route::get('/checkpoints/download-bulk', [\App\Http\Controllers\ZoneCommander\CheckpointController::class, 'downloadBulk'])
            ->middleware('permission:zone.view.sites')
            ->name('checkpoints.download-bulk');
    });

    // Guard profile routes (for guard role users)
    Route::middleware(['role:guard'])->prefix('guard')->name('guard.')->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Guards\DirectoryController::class, 'myDashboard'])->name('dashboard');
        Route::get('/me', [\App\Http\Controllers\Guards\ProfileController::class, 'index'])->name('profile');
    });

    Route::middleware(['role:supervisor,admin,super_admin'])->prefix('supervisor')->name('supervisor.')->group(function () {
        Route::get('/assignments', [\App\Http\Controllers\Guards\AssignmentController::class, 'index'])->name('assignments.index');
        Route::post('/assignments/assign', [\App\Http\Controllers\Guards\AssignmentController::class, 'assign'])->name('assignments.assign');
        Route::delete('/assignments/unassign/{assignment}', [\App\Http\Controllers\Guards\AssignmentController::class, 'unassign'])->name('assignments.unassign');
    });

    // Read-only Guards directory for authenticated non-client users
    Route::get('/guards', [\App\Http\Controllers\Guards\DirectoryController::class, 'index'])->name('guards.index');
    Route::get('/guards/{guard}/json', [\App\Http\Controllers\Guards\DirectoryController::class, 'showJson'])->name('guards.json');

    Route::post('shifts/precheck', [\App\Http\Controllers\ShiftPrecheckController::class, 'precheck'])
        ->middleware(['role:supervisor'])
        ->name('shifts.precheck');

    // Client routes are now moved to the admin group
    
    Route::post('/guards/assign-supervisor', [App\Http\Controllers\Admin\GuardAssignmentController::class, 'assignToSupervisor'])->middleware('role:admin,super_admin,zone_commander')->name('guards.assign-supervisor');
    Route::post('/guards/unassign-supervisor', [App\Http\Controllers\Admin\GuardAssignmentController::class, 'unassignFromSupervisor'])->middleware('role:admin,super_admin,zone_commander')->name('guards.unassign-supervisor');
    
    // Admin User Management routes exist under the admin prefix in routes/modules/admin.php

    // Cross-module: legacy Expense Request aliases (now forwards to unified requisitions)
    Route::get('/request/expense', function() {
        return redirect()->route('requisitions.index');
    })->name('expense.request.create');
    Route::post('/request/expense', function(\Illuminate\Http\Request $request) {
        return app(\App\Http\Controllers\Requisitions\RequisitionController::class)->store($request);
    })->name('expense.request.store');

    // Profile routes (edit/update/avatar)
    Route::get('/profile', [\App\Http\Controllers\ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [\App\Http\Controllers\ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [\App\Http\Controllers\ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::post('/profile/avatar', [\App\Http\Controllers\ProfileController::class, 'updateAvatar'])->name('profile.avatar');

    // Profile dashboard (commissions, payroll summaries)
    Route::get('/me', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'index'])->name('profile.dashboard');
    Route::get('/me/payslips', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'payslips'])->name('profile.payslips');
    Route::get('/me/payslips/{entry}', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'downloadPayslip'])
        ->name('profile.payslips.download');
    Route::post('/me/commissions/{commission}/claim', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'claim'])->name('profile.commissions.claim');

    // Tasks - View and completion accessible to all authenticated users
    Route::middleware(['auth'])->group(function () {
        Route::get('/tasks', [\App\Http\Controllers\TaskController::class, 'dashboard'])->name('tasks.dashboard');
        Route::get('/tasks/my-tasks', [\App\Http\Controllers\TaskController::class, 'myTasks'])->name('tasks.my');
        Route::post('/tasks/{task}/complete', [\App\Http\Controllers\TaskController::class, 'complete'])->name('tasks.complete');
    });

    // Tasks - Management restricted to front-office roles only
    Route::middleware(['auth', 'role:executive_assistant|receptionist|personal_assistant|admin|super_admin'])->group(function () {
        Route::post('/tasks', [\App\Http\Controllers\TaskController::class, 'store'])->name('tasks.store');
        Route::put('/tasks/{task}', [\App\Http\Controllers\TaskController::class, 'update'])->name('tasks.update');
        Route::post('/tasks/bulk-update', [\App\Http\Controllers\TaskController::class, 'bulkUpdate'])->name('tasks.bulk.update');
        Route::post('/tasks/{task}/comment', [\App\Http\Controllers\TaskController::class, 'addComment'])->name('tasks.comment.add');
        Route::post('/tasks/{task}/time', [\App\Http\Controllers\TaskController::class, 'logTime'])->name('tasks.time.log');
        Route::get('/tasks/templates', [\App\Http\Controllers\TaskController::class, 'templates'])->name('tasks.templates');
        Route::post('/tasks/templates', [\App\Http\Controllers\TaskController::class, 'storeTemplate'])->name('tasks.templates.store');
        Route::delete('/tasks/{task}', [\App\Http\Controllers\TaskController::class, 'destroy'])->name('tasks.destroy');
    });

    // Documents - Accessible to all authenticated users
    Route::middleware(['auth'])->group(function () {
        Route::get('/documents', [\App\Http\Controllers\DocumentController::class, 'index'])->name('documents.index');
        Route::get('/documents/create', [\App\Http\Controllers\DocumentController::class, 'create'])->name('documents.create');
        Route::get('/documents/{document}', [\App\Http\Controllers\DocumentController::class, 'show'])->name('documents.show');
        Route::get('/documents/{document}/preview', [\App\Http\Controllers\DocumentController::class, 'preview'])->name('documents.preview');
        Route::get('/documents/{document}/download', [\App\Http\Controllers\DocumentController::class, 'download'])->name('documents.download');
        
        // Create and update restricted to authenticated users
        Route::post('/documents', [\App\Http\Controllers\DocumentController::class, 'store'])->name('documents.store');
        Route::get('/documents/{document}/edit', [\App\Http\Controllers\DocumentController::class, 'edit'])->name('documents.edit');
        Route::put('/documents/{document}', [\App\Http\Controllers\DocumentController::class, 'update'])->name('documents.update');
        Route::delete('/documents/{document}', [\App\Http\Controllers\DocumentController::class, 'destroy'])->name('documents.destroy');
        
        // Comments
        Route::post('/documents/{document}/comments', [\App\Http\Controllers\DocumentController::class, 'addComment'])->name('documents.comments.add');
        Route::delete('/documents/comments/{comment}', [\App\Http\Controllers\DocumentController::class, 'deleteComment'])->name('documents.comments.delete');
        
        // Sharing
        Route::post('/documents/{document}/share', [\App\Http\Controllers\DocumentController::class, 'share'])->name('documents.share');
        Route::delete('/documents/{document}/shares/{share}', [\App\Http\Controllers\DocumentController::class, 'revokeShare'])->name('documents.shares.revoke');
        
        // Versioning
        Route::post('/documents/{document}/versions', [\App\Http\Controllers\DocumentController::class, 'createVersion'])->name('documents.versions.create');
        Route::post('/documents/versions/{version}/restore', [\App\Http\Controllers\DocumentController::class, 'restoreVersion'])->name('documents.versions.restore');
    });

});

// Incentive Dashboard API Routes
Route::middleware(['auth'])->prefix('api/incentives')->name('api.incentives.')->group(function () {
    Route::get('/summary', [\App\Http\Controllers\IncentiveDashboardController::class, 'summary'])->name('summary');
    Route::post('/calculate', [\App\Http\Controllers\IncentiveDashboardController::class, 'quickCalculate'])->name('calculate');
});
