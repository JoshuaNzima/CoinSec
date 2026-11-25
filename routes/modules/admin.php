<?php

use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:client'])
    ->prefix('client')
    ->name('client.')
    ->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Client\DashboardController::class, 'index'])->name('dashboard');
        Route::get('/contracts', [\App\Http\Controllers\Client\ContractController::class, 'index'])->name('contracts.index');
        Route::post('/contracts/{contract}/sign', [\App\Http\Controllers\Client\ContractController::class, 'sign'])->name('contracts.sign');
        Route::post('/contracts/{contract}/remind-later', [\App\Http\Controllers\Client\ContractController::class, 'remindLater'])->name('contracts.remind-later');
        Route::post('/contracts/{contract}/hard-copy', [\App\Http\Controllers\Client\ContractController::class, 'hardCopy'])->name('contracts.hard-copy');
        Route::get('/contracts/{contract}/download', [\App\Http\Controllers\Client\ContractController::class, 'download'])->name('contracts.download');
        Route::get('/contracts/{contract}/view', [\App\Http\Controllers\Client\ContractController::class, 'view'])->name('contracts.view');
        Route::get('/contracts/{contract}/content', [\App\Http\Controllers\Client\ContractController::class, 'content'])->name('contracts.content');
    });

Route::middleware(['auth', 'role:admin,super_admin,marketing,marketing_officer,marketing_manager'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/marketing', [\App\Http\Controllers\Admin\MarketingController::class, 'index'])->name('marketing');

        Route::get('/marketing/me', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'index'])->name('marketing.profile');

        Route::prefix('marketing')->name('marketing.')->group(function () {
            Route::get('/campaigns/{campaign}/json', [\App\Http\Controllers\Admin\MarketingCampaignController::class, 'showJson'])->name('campaigns.json');
            Route::resource('campaigns', \App\Http\Controllers\Admin\MarketingCampaignController::class)->except(['show', 'create', 'edit']);
            Route::get('/leads', [\App\Http\Controllers\Admin\LeadController::class, 'index'])->name('leads.index');
            Route::get('/leads/{lead}/json', [\App\Http\Controllers\Admin\LeadController::class, 'showJson'])->name('leads.json');
            Route::post('/leads/{lead}/convert', [\App\Http\Controllers\Admin\LeadController::class, 'convertToClient'])->name('leads.convert');
            Route::post('/leads/{lead}/status', [\App\Http\Controllers\Admin\LeadController::class, 'updateStatus'])->name('leads.status');
            Route::post('/leads/{lead}/recalculate-score', [\App\Http\Controllers\Admin\LeadController::class, 'recalculateScore'])->name('leads.recalculate-score');
            Route::resource('leads', \App\Http\Controllers\Admin\LeadController::class)->except(['show', 'create', 'edit', 'index']);
            Route::get('/analytics', [\App\Http\Controllers\Admin\MarketingAnalyticsController::class, 'index'])->name('analytics');
            Route::get('/settings', [\App\Http\Controllers\Admin\MarketingSettingController::class, 'index'])->name('settings');
            Route::post('/settings', [\App\Http\Controllers\Admin\MarketingSettingController::class, 'update'])->name('settings.update');
        });
    });

// Admin module-scoped routes
Route::middleware(['auth', 'role:admin,super_admin,finance_officer,business_dev,business_development,bdo'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('dashboard');
        Route::get('/dashboard/operations', [\App\Http\Controllers\Admin\DashboardController::class, 'operations'])->name('dashboard.operations');
        Route::get('/dashboard/hr-metrics', [\App\Http\Controllers\Admin\DashboardController::class, 'hrMetrics'])->name('dashboard.hr-metrics');
        Route::get('/dashboard/finance-snapshot', [\App\Http\Controllers\Admin\DashboardController::class, 'financeSnapshot'])->name('dashboard.finance-snapshot');
        Route::get('/dashboard/control-room', [\App\Http\Controllers\Admin\DashboardController::class, 'controlRoomSnapshot'])->name('dashboard.control-room');
        Route::get('/dashboard/assets', [\App\Http\Controllers\Admin\DashboardController::class, 'assetsOverview'])->name('dashboard.assets');
        Route::get('/dashboard/incentives', [\App\Http\Controllers\Admin\DashboardController::class, 'incentivesTab'])->name('dashboard.incentives');
        Route::get('/dashboard/analytics', [\App\Http\Controllers\Admin\DashboardController::class, 'analytics'])->name('dashboard.analytics');
        Route::get('/me', [\App\Http\Controllers\Admin\ProfileController::class, 'index'])->name('profile');
        Route::get('/settings', [\App\Http\Controllers\Admin\SettingController::class, 'index'])->name('settings.index');
        Route::prefix('qr-codes')->name('qr-codes.')->group(function () {
            Route::get('/', [\App\Http\Controllers\SupervisorQRCodesController::class, 'index'])->name('index');
            Route::get('/download-bulk', [\App\Http\Controllers\SupervisorQRCodesController::class, 'downloadBulk'])->name('download-bulk');
            Route::get('/download-saved', [\App\Http\Controllers\SupervisorQRCodesController::class, 'downloadSaved'])->name('download-saved');
            Route::get('/list-saved', [\App\Http\Controllers\SupervisorQRCodesController::class, 'listSaved'])->name('list-saved');
        });
        // Finance Settings endpoints
        Route::post('/settings/finance/payroll-defaults', [\App\Http\Controllers\Admin\FinanceSettingController::class, 'updatePayrollDefaults'])
            ->name('settings.finance.payroll-defaults');
        Route::post('/settings/finance/pay-profiles', [\App\Http\Controllers\Admin\FinanceSettingController::class, 'storePayProfile'])
            ->name('settings.finance.pay-profiles.store');
        Route::put('/settings/finance/pay-profiles/{payProfile}', [\App\Http\Controllers\Admin\FinanceSettingController::class, 'updatePayProfile'])
            ->name('settings.finance.pay-profiles.update');
        Route::delete('/settings/finance/pay-profiles/{payProfile}', [\App\Http\Controllers\Admin\FinanceSettingController::class, 'destroyPayProfile'])
            ->name('settings.finance.pay-profiles.destroy');
        // HR Settings endpoints (Guard Grades)
        Route::post('/settings/hr/guard-grades', [\App\Http\Controllers\Admin\GuardGradeController::class, 'store'])
            ->name('settings.hr.guard-grades.store');
        Route::put('/settings/hr/guard-grades/{guardGrade}', [\App\Http\Controllers\Admin\GuardGradeController::class, 'update'])
            ->name('settings.hr.guard-grades.update');
        Route::delete('/settings/hr/guard-grades/{guardGrade}', [\App\Http\Controllers\Admin\GuardGradeController::class, 'destroy'])
            ->name('settings.hr.guard-grades.destroy');
        Route::get('/reports', [\App\Http\Controllers\Admin\ReportController::class, 'index'])->name('reports.index');
        // Client contract archive (signed / hard-copy records)
        Route::get('/contracts/archive', [\App\Http\Controllers\Admin\ContractArchiveController::class, 'index'])->name('contracts.archive');
        // Contract file access for staff (archive download/view) — the client
        // routes are role:client only, so admins need their own mount point.
        // ContractController@authorizeAccess already allows admin/finance roles.
        Route::get('/contracts/{contract}/download', [\App\Http\Controllers\Client\ContractController::class, 'download'])->name('contracts.download');
        Route::get('/contracts/{contract}/view', [\App\Http\Controllers\Client\ContractController::class, 'view'])->name('contracts.view');
        Route::get('/modules', [\App\Http\Controllers\Admin\ModuleController::class, 'index'])->name('modules.index');
        Route::get('/modules/{module}', [\App\Http\Controllers\Admin\ModuleSummaryController::class, 'show'])->name('modules.summary');
        Route::resource('users', \App\Http\Controllers\Admin\UserController::class);

        // Client Users Management (super_admin only)
        Route::middleware(['role:super_admin'])->prefix('client-users')->name('client-users.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\ClientUserController::class, 'index'])->name('index');
            Route::post('/', [\App\Http\Controllers\Admin\ClientUserController::class, 'store'])->name('store');
            Route::post('/{user}/toggle-status', [\App\Http\Controllers\Admin\ClientUserController::class, 'toggleStatus'])->name('toggle-status');
            Route::post('/{user}/send-reset-link', [\App\Http\Controllers\Admin\ClientUserController::class, 'sendResetLink'])->name('send-reset-link');
            Route::delete('/{user}', [\App\Http\Controllers\Admin\ClientUserController::class, 'destroy'])->name('destroy');
        });

        Route::get('/clients/dashboard', [\App\Http\Controllers\Admin\ClientDashboardController::class, 'index'])
            ->middleware('can:viewAny,App\Models\Client')
            ->name('clients.dashboard');
        // Clients Management
        Route::prefix('clients')->name('clients.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\ClientController::class, 'index'])
                ->middleware('can:viewAny,App\Models\Client')
                ->name('index');
            Route::post('/', [\App\Http\Controllers\Admin\ClientController::class, 'store'])
                ->middleware('can:create,App\Models\Client')
                ->name('store');
            
            // Bulk Import (must come before /{client} route)
            Route::get('/bulk-import-template', [\App\Http\Controllers\Admin\ClientController::class, 'bulkImportTemplate'])
                ->middleware('can:create,App\Models\Client')
                ->name('bulk-import-template');
            Route::post('/bulk-import', [\App\Http\Controllers\Admin\ClientController::class, 'bulkImport'])
                ->middleware('can:create,App\Models\Client')
                ->name('bulk-import');
            
            // Client-specific routes (parameter routes must come after specific routes)
            // Standalone show page removed; use modal instead. Keep JSON and edit routes.
            // JSON API for fetching a single client (used by modal pre-fill)
            Route::get('/{client}/json', [\App\Http\Controllers\Admin\ClientController::class, 'apiShow'])
                ->middleware('can:view,client')
                ->name('json');
            // JSON API for listing all client sites (active), supports optional search and zone filter
            Route::get('/sites/json', [\App\Http\Controllers\Admin\ClientController::class, 'sitesJson'])
                ->middleware('can:viewAny,App\Models\Client')
                ->name('sites.json');

            // QR Code helpers for Admin module (must not depend on control-room role middleware)
            Route::get('/sites/{site}/qr-code', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'siteQr'])
                ->middleware('can:viewAny,App\Models\Client')
                ->whereNumber('site')
                ->name('sites.qr');
            Route::get('/sites/{site}/qr-print', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'siteQrPrint'])
                ->middleware('can:viewAny,App\Models\Client')
                ->whereNumber('site')
                ->name('sites.qr-print');
            // Note: edit page removed - use modal via clients.json + EditClientModal on index
            Route::put('/{client}', [\App\Http\Controllers\Admin\ClientController::class, 'update'])
                ->middleware('can:update,client')
                ->name('update');
            Route::delete('/{client}', [\App\Http\Controllers\Admin\ClientController::class, 'destroy'])
                ->middleware('can:delete,client')
                ->name('destroy');
            Route::post('/{client}/services', [\App\Http\Controllers\Admin\ClientController::class, 'updateServices'])
                ->middleware('can:update,client')
                ->name('services.update');
            
            // Sites Management
            Route::get('/{client}/sites/create', [\App\Http\Controllers\Admin\ClientController::class, 'createSite'])
                ->middleware('can:manageSites,client')
                ->name('sites.create');
            Route::post('/{client}/sites', [\App\Http\Controllers\Admin\ClientController::class, 'storeSite'])
                ->middleware('can:manageSites,client')
                ->name('sites.store');
            Route::get('/{client}/sites/{site}/json', [\App\Http\Controllers\Admin\ClientController::class, 'siteJson'])
                ->middleware('can:view,client')
                ->whereNumber('site')
                ->name('sites.show-json');
            Route::put('/{client}/sites/{site}', [\App\Http\Controllers\Admin\ClientController::class, 'updateSite'])
                ->middleware('can:manageSites,client')
                ->whereNumber('site')
                ->name('sites.update');
            Route::delete('/{client}/sites/{site}', [\App\Http\Controllers\Admin\ClientController::class, 'destroySite'])
                ->middleware('can:manageSites,client')
                ->whereNumber('site')
                ->name('sites.destroy');
            Route::get('/{client}/sites/deleted/json', [\App\Http\Controllers\Admin\ClientController::class, 'deletedSitesJson'])
                ->middleware('can:view,client')
                ->name('sites.deleted-json');
            Route::post('/{client}/sites/{site}/restore', [\App\Http\Controllers\Admin\ClientController::class, 'restoreSite'])
                ->middleware('can:manageSites,client')
                ->whereNumber('site')
                ->name('sites.restore');
            Route::post('/sites/bulk-update', [\App\Http\Controllers\Admin\ClientController::class, 'bulkUpdateSites'])
                ->middleware('can:manageSites,App\Models\Client')
                ->name('sites.bulk-update');
            
            // Client status toggle (activate/deactivate)
            Route::post('/{client}/toggle-status', [\App\Http\Controllers\Admin\ClientController::class, 'toggleStatus'])
                ->middleware('can:update,client')
                ->name('toggle-status');

            // Supervisor/Sergeant assignment
            Route::middleware(['role:super_admin'])->group(function () {
                Route::post('/{client}/assign-supervisor', [\App\Http\Controllers\Admin\ClientController::class, 'assignSupervisor'])->name('assign-supervisor');
                Route::post('/{client}/unassign-supervisor', [\App\Http\Controllers\Admin\ClientController::class, 'unassignSupervisor'])->name('unassign-supervisor');
                Route::post('/{client}/assign-sergeant', [\App\Http\Controllers\Admin\ClientController::class, 'assignSergeant'])->name('assign-sergeant');
                Route::post('/{client}/unassign-sergeant', [\App\Http\Controllers\Admin\ClientController::class, 'unassignSergeant'])->name('unassign-sergeant');
            });
        });

        // Services Management
        Route::prefix('services')->name('services.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\ServicesController::class, 'index'])->name('index');
            Route::post('/', [\App\Http\Controllers\Admin\ServicesController::class, 'store'])->name('store');
            Route::put('/{service}', [\App\Http\Controllers\Admin\ServicesController::class, 'update'])->name('update');
            Route::delete('/{service}', [\App\Http\Controllers\Admin\ServicesController::class, 'destroy'])->name('destroy');
        });
        // Client Sites nested routes
        // Client site routes moved into clients group above
        Route::get('/guards/dashboard', [\App\Http\Controllers\Admin\GuardController::class, 'dashboard'])->name('guards.dashboard');
        // JSON API for fetching a single guard (used by modal pre-fill)
        Route::get('/guards/{guard}/json', [\App\Http\Controllers\Admin\GuardController::class, 'apiShow'])->name('guards.json');
        // CSV Export for guards (shared with Control Room export implementation)
        Route::get('/guards/export', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'export'])
            ->middleware('can:viewAny,App\Models\Guards\Guard')
            ->name('guards.export');
        Route::resource('guards', \App\Http\Controllers\Admin\GuardController::class)->except(['create', 'edit', 'show', 'destroy']);
        // Bulk import guards
        Route::get('/guards/bulk-import-template', [\App\Http\Controllers\Admin\GuardController::class, 'bulkImportTemplate'])->name('guards.bulk-import-template');
        Route::post('/guards/bulk-import', [\App\Http\Controllers\Admin\GuardController::class, 'bulkImport'])->name('guards.bulk-import');
        // Quick status actions for guards
        Route::post('/guards/{guard}/suspend', [\App\Http\Controllers\Admin\GuardController::class, 'suspend'])->name('guards.suspend');
        Route::post('/guards/{guard}/reinstate', [\App\Http\Controllers\Admin\GuardController::class, 'reinstate'])->name('guards.reinstate');
        Route::post('/guards/{guard}/dismiss', [\App\Http\Controllers\Admin\GuardController::class, 'dismiss'])->name('guards.dismiss');
        Route::post('/guards/{guard}/abscond', [\App\Http\Controllers\Admin\GuardController::class, 'abscond'])->name('guards.abscond');
        Route::post('/guards/{guard}/resign', [\App\Http\Controllers\Admin\GuardController::class, 'resign'])->name('guards.resign');
        // Guard compliance update
        Route::post('/guards/{guard}/compliance', [\App\Http\Controllers\Admin\GuardController::class, 'updateCompliance'])->name('guards.compliance');
        // Guard assignment to client site
        Route::post('/guards/assign-site', [\App\Http\Controllers\Admin\GuardAssignmentController::class, 'assignToSite'])->name('guards.assign-site');
        Route::post('/guards/unassign-site', [\App\Http\Controllers\Admin\GuardAssignmentController::class, 'unassignFromSite'])->name('guards.unassign-site');
        // Guard promotion (admin access)
        Route::post('/guards/{guard}/promote', [\App\Http\Controllers\HR\EmployeeController::class, 'promote'])->name('guards.promote');
        // Admin Finance landing (module-level admin page)
        Route::get('/finance', [\App\Http\Controllers\Admin\FinanceController::class, 'index'])->name('finance');

        

        

        // Payments checker
        Route::get('/payments', [\App\Http\Controllers\Admin\PaymentController::class, 'index'])->name('payments.index');
        Route::post('/payments/toggle', [\App\Http\Controllers\Admin\PaymentController::class, 'toggle'])->name('payments.toggle');

        // Approvals (admin managing finance approvals)
        Route::prefix('approvals')->name('approvals.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Finance\ApprovalController::class, 'index'])->name('index');
            Route::get('/{approval}', [\App\Http\Controllers\Finance\ApprovalController::class, 'show'])->name('show');
            Route::post('/{approval}/approve', [\App\Http\Controllers\Finance\ApprovalController::class, 'approve'])->name('approve');
            Route::post('/{approval}/reject', [\App\Http\Controllers\Finance\ApprovalController::class, 'reject'])->name('reject');
        });

        // Front Desk module (admin-scoped)
        Route::get('/front-desk', [\App\Http\Controllers\Admin\FrontDeskController::class, 'index'])->name('front-desk');
        Route::prefix('front-desk')->name('front-desk.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\FrontDeskController::class, 'index'])->name('index');
            Route::get('/me', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'index'])->name('profile');

            // Visitors
            Route::get('/visitors', [\App\Http\Controllers\Admin\VisitorController::class, 'index'])->name('visitors.index');
            Route::post('/visitors', [\App\Http\Controllers\Admin\VisitorController::class, 'store'])->name('visitors.store');
            Route::put('/visitors/{visitor}', [\App\Http\Controllers\Admin\VisitorController::class, 'update'])->name('visitors.update');
            Route::delete('/visitors/{visitor}', [\App\Http\Controllers\Admin\VisitorController::class, 'destroy'])->name('visitors.destroy');
            Route::get('/visitors/{visitor}/json', [\App\Http\Controllers\Admin\VisitorController::class, 'showJson'])->name('visitors.json');

            // Tickets
            Route::get('/tickets', [\App\Http\Controllers\Admin\TicketController::class, 'index'])->name('tickets.index');
            Route::post('/tickets', [\App\Http\Controllers\Admin\TicketController::class, 'store'])->name('tickets.store');
            Route::put('/tickets/{ticket}', [\App\Http\Controllers\Admin\TicketController::class, 'update'])->name('tickets.update');
            Route::delete('/tickets/{ticket}', [\App\Http\Controllers\Admin\TicketController::class, 'destroy'])->name('tickets.destroy');
            Route::get('/tickets/{ticket}/json', [\App\Http\Controllers\Admin\TicketController::class, 'showJson'])->name('tickets.json');

            // Settings
            Route::get('/settings', [\App\Http\Controllers\Admin\FrontDeskSettingController::class, 'index'])->name('settings');
            Route::post('/settings', [\App\Http\Controllers\Admin\FrontDeskSettingController::class, 'update'])->name('settings.update');
        });

        // Downs (admin can view same control-room UI for now)
        Route::get('/downs', [\App\Http\Controllers\ControlRoom\DownController::class, 'index'])->name('downs.index');
        Route::post('/downs', [\App\Http\Controllers\ControlRoom\DownController::class, 'store'])->name('downs.store');
        Route::post('/downs/{down}/escalate', [\App\Http\Controllers\ControlRoom\DownController::class, 'escalate'])->name('downs.escalate');
        Route::post('/downs/{down}/resolve', [\App\Http\Controllers\ControlRoom\DownController::class, 'resolve'])->name('downs.resolve');
        Route::post('/downs/{down}/abscond', [\App\Http\Controllers\ControlRoom\DownController::class, 'abscond'])->name('downs.abscond');

        // Guards search helper (used by Admin Downs to link a guard)
        Route::get('/guards/search', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'search'])->name('guards.search');

        // Admin Control Room dashboard
        Route::get('/control-room', [\App\Http\Controllers\Admin\ControlRoomController::class, 'dashboard'])->name('control-room.dashboard');

        // Zone Commander mini dashboard (admin window)
        Route::get('/zone-commander/window', [\App\Http\Controllers\Admin\ZoneCommanderWindowController::class, 'index'])->name('zone-commander.window');
    });

Route::middleware(['auth', 'role:admin,super_admin,business_dev,business_development,bdo'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('/business-dev', [\App\Http\Controllers\Admin\BusinessDevController::class, 'index'])->name('business-dev');

        Route::get('/business-dev/me', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'index'])->name('business-dev.profile');

        Route::prefix('business-dev')->name('business-dev.')->group(function () {
            // Expose sites data to Business Dev module (read-only JSON for lookups/search)
            Route::get('/sites/json', [\App\Http\Controllers\Admin\ClientController::class, 'sitesJson'])
                ->name('sites.json');

            Route::get('/events/{event}/json', [\App\Http\Controllers\Admin\BusinessDevEventController::class, 'showJson'])
                ->name('events.json');

            Route::resource('events', \App\Http\Controllers\Admin\BusinessDevEventController::class)
                ->except(['show', 'create', 'edit']);

            Route::post('/events/{event}/invoice', [\App\Http\Controllers\Admin\BusinessDevEventController::class, 'createInvoice'])
                ->name('events.invoice');

            // Contracts management
            Route::get('/contracts/{contract}/json', [\App\Http\Controllers\Admin\ContractController::class, 'showJson'])
                ->name('contracts.json');
            Route::resource('contracts', \App\Http\Controllers\Admin\ContractController::class)
                ->except(['show', 'create', 'edit']);

            Route::get('/settings', [\App\Http\Controllers\Admin\BusinessDevSettingController::class, 'index'])->name('settings');
            Route::post('/settings', [\App\Http\Controllers\Admin\BusinessDevSettingController::class, 'update'])->name('settings.update');
            Route::post('/settings/signatory', [\App\Http\Controllers\Admin\BusinessDevSettingController::class, 'updateSignatory'])->name('settings.signatory.update');
            Route::get('/settings/signature', [\App\Http\Controllers\Admin\BusinessDevSettingController::class, 'signature'])->name('settings.signature');

            // Business Dev Operations page. The payload is the dashboard's own
            // KPI block, built by BusinessDevController@summary; this used to
            // be a forty-line closure here holding a second copy of it.
            Route::get('/ops', [\App\Http\Controllers\Admin\BusinessDevController::class, 'ops'])->name('ops');

            // K9 module under Business Dev (the same officers run both)
            Route::prefix('k9')->name('k9.')->group(function () {
                Route::get('/dashboard', [\App\Http\Controllers\Admin\K9\K9DashboardController::class, 'index'])->name('dashboard');

                Route::get('/dogs', [\App\Http\Controllers\Admin\K9\K9DogController::class, 'index'])->name('dogs');
                Route::post('/dogs', [\App\Http\Controllers\Admin\K9\K9DogController::class, 'store'])->name('dogs.store');
                Route::put('/dogs/{dog}', [\App\Http\Controllers\Admin\K9\K9DogController::class, 'update'])->name('dogs.update');
                Route::delete('/dogs/{dog}', [\App\Http\Controllers\Admin\K9\K9DogController::class, 'destroy'])->name('dogs.destroy');

                // Certifications hang off the dog they belong to.
                Route::post('/dogs/{dog}/certifications', [\App\Http\Controllers\Admin\K9\K9CertificationController::class, 'store'])->name('certifications.store');
                Route::put('/certifications/{certification}', [\App\Http\Controllers\Admin\K9\K9CertificationController::class, 'update'])->name('certifications.update');
                Route::delete('/certifications/{certification}', [\App\Http\Controllers\Admin\K9\K9CertificationController::class, 'destroy'])->name('certifications.destroy');

                Route::get('/handlers', [\App\Http\Controllers\Admin\K9\K9HandlerController::class, 'index'])->name('handlers');
                Route::post('/handlers', [\App\Http\Controllers\Admin\K9\K9HandlerController::class, 'store'])->name('handlers.store');
                Route::put('/handlers/{handler}', [\App\Http\Controllers\Admin\K9\K9HandlerController::class, 'update'])->name('handlers.update');
                Route::delete('/handlers/{handler}', [\App\Http\Controllers\Admin\K9\K9HandlerController::class, 'destroy'])->name('handlers.destroy');

                Route::get('/deployments', [\App\Http\Controllers\Admin\K9\K9DeploymentController::class, 'index'])->name('deployments');
                Route::post('/deployments', [\App\Http\Controllers\Admin\K9\K9DeploymentController::class, 'store'])->name('deployments.store');
                Route::put('/deployments/{deployment}', [\App\Http\Controllers\Admin\K9\K9DeploymentController::class, 'update'])->name('deployments.update');
                Route::delete('/deployments/{deployment}', [\App\Http\Controllers\Admin\K9\K9DeploymentController::class, 'destroy'])->name('deployments.destroy');
            });

            // Commissions - for client acquisition
            Route::prefix('commissions')->name('commissions.')->group(function () {
                Route::get('/', [\App\Http\Controllers\Admin\CommissionController::class, 'index'])->name('index');
                Route::get('/create', [\App\Http\Controllers\Admin\CommissionController::class, 'create'])->name('create');
                Route::post('/', [\App\Http\Controllers\Admin\CommissionController::class, 'store'])->name('store');
                Route::get('/{commission}', [\App\Http\Controllers\Admin\CommissionController::class, 'show'])->name('show');
                Route::get('/{commission}/edit', [\App\Http\Controllers\Admin\CommissionController::class, 'edit'])->name('edit');
                Route::put('/{commission}', [\App\Http\Controllers\Admin\CommissionController::class, 'update'])->name('update');
                Route::delete('/{commission}', [\App\Http\Controllers\Admin\CommissionController::class, 'destroy'])->name('destroy');
                Route::post('/{commission}/approve', [\App\Http\Controllers\Admin\CommissionController::class, 'approve'])->name('approve');
                Route::post('/{commission}/pay', [\App\Http\Controllers\Admin\CommissionController::class, 'markAsPaid'])->name('pay');
                Route::post('/{commission}/reject', [\App\Http\Controllers\Admin\CommissionController::class, 'reject'])->name('reject');
            });

            // Incentives - monthly performance-based for supervisors/sergeants
            Route::prefix('incentives')->name('incentives.')->group(function () {
                Route::get('/', [\App\Http\Controllers\Admin\IncentiveController::class, 'index'])->name('index');
                Route::get('/profiles', [\App\Http\Controllers\Admin\IncentiveController::class, 'profiles'])->name('profiles');
                Route::put('/profiles/{profile}', [\App\Http\Controllers\Admin\IncentiveController::class, 'updateProfile'])->name('profiles.update');
                Route::post('/calculate', [\App\Http\Controllers\Admin\IncentiveController::class, 'calculate'])->name('calculate');
                Route::post('/records/{record}/approve', [\App\Http\Controllers\Admin\IncentiveController::class, 'approve'])->name('approve');
                Route::post('/records/{record}/pay', [\App\Http\Controllers\Admin\IncentiveController::class, 'markAsPaid'])->name('pay');
            });
        });
    });
