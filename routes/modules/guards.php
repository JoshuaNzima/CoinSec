<?php

use App\Http\Controllers\Admin\ClientController;
use App\Http\Controllers\Guards\AssignmentController;
use App\Http\Controllers\Guards\CalendarController;
use App\Http\Controllers\Guards\IncidentController;
use App\Http\Controllers\Supervisor\IncidentController as SupervisorIncidentController;
use App\Http\Controllers\Supervisor\PatrolController as SupervisorPatrolController;
use App\Http\Controllers\Guards\OperationsController;
use App\Http\Controllers\Guards\SupervisorController;
use App\Http\Controllers\Guards\SupervisorAssignmentController;
use App\Http\Controllers\Supervisor\SettingsController;
use App\Http\Controllers\Guards\DownReportController;
use App\Http\Controllers\HR\ArchivedController;
use App\Http\Controllers\HR\LeaveController;
use App\Http\Controllers\Reports\ActivityLogController;
use App\Http\Controllers\Reports\ReportController;
use App\Http\Controllers\Guards\SiteScanController;
use App\Http\Controllers\Supervisor\ShiftController as SupervisorShiftController;

Route::middleware(['auth'])->group(function () {

    // Supervisor routes (also accessible by sergeants with roaming permissions)
    Route::middleware(['role:supervisor|sergeant'])->prefix('supervisor')->name('supervisor.')->group(function () {
        // Dashboard now points directly to Overview (avoids redirect flash)
        Route::get('/dashboard', [SupervisorController::class, 'overview'])->name('dashboard');
        Route::get('/me', [\App\Http\Controllers\Supervisor\ProfileController::class, 'index'])->name('profile');
        Route::get('/settings', [SettingsController::class, 'index'])->name('settings');
        Route::post('/settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::get('/overview', [SupervisorController::class, 'overview'])->name('overview');
        Route::get('/analytics', [SupervisorController::class, 'analytics'])->name('analytics');
        Route::get('/attendance', [SupervisorController::class, 'attendance'])->name('attendance');
        Route::get('/guards', [SupervisorController::class, 'guards'])->name('guards');
        Route::get('/reports', [SupervisorController::class, 'reports'])->name('reports');

        // Shifts (Supervisor Improvement Plan, Phase 3.1/3.3). This replaces the
        // old `supervisor.shifts` route, which rendered `Guards/Shifts/Index` -
        // a page that does not exist - so it 500'd (break B2 in the plan).
        // The supervisor writes shifts for their own guard pool only, and can
        // start / end / cancel / delete a shift through the model's lifecycle.
        Route::get('/shifts', [SupervisorShiftController::class, 'index'])->name('shifts.index');
        Route::post('/shifts', [SupervisorShiftController::class, 'store'])->name('shifts.store');
        Route::put('/shifts/{shift}', [SupervisorShiftController::class, 'update'])->whereNumber('shift')->name('shifts.update');
        Route::post('/shifts/{shift}/start', [SupervisorShiftController::class, 'start'])->whereNumber('shift')->name('shifts.start');
        Route::post('/shifts/{shift}/end', [SupervisorShiftController::class, 'end'])->whereNumber('shift')->name('shifts.end');
        Route::post('/shifts/{shift}/cancel', [SupervisorShiftController::class, 'cancel'])->whereNumber('shift')->name('shifts.cancel');
        Route::delete('/shifts/{shift}', [SupervisorShiftController::class, 'destroy'])->whereNumber('shift')->name('shifts.destroy');

        // Legacy alias (plan 3.3). `supervisor.shifts` was the name of the broken
        // B2 route. Laravel keeps exactly one route name per URI, so the alias
        // cannot share /supervisor/shifts with the canonical shifts.index - it is
        // exposed as a redirect instead, which still lets every
        // route('supervisor.shifts') call resolve to a working URL.
        Route::redirect('/shifts/legacy', '/supervisor/shifts')->name('shifts');
        Route::get('/reports/pdf', [SupervisorController::class, 'reportsPdf'])->name('reports.pdf');
        Route::get('/reports/csv', [SupervisorController::class, 'reportsCsv'])->name('reports.csv');
        Route::post('/reports/email', [SupervisorController::class, 'reportsEmail'])->name('reports.email');

        Route::get('guards/{guard}', [SupervisorController::class, 'showGuard'])->name('guards.show');

        // Incidents (Supervisor Improvement Plan, Phase 2.5). A second entry point
        // into the shared incidents module the Control Room owns - never a fork.
        // `/create` is registered before the `{incident}` routes so it is not
        // captured by the incident parameter.
        Route::get('/incidents', [SupervisorIncidentController::class, 'index'])->name('incidents.index');
        Route::get('/incidents/create', [SupervisorIncidentController::class, 'create'])->name('incidents.create');
        Route::post('/incidents', [SupervisorIncidentController::class, 'store'])->name('incidents.store');
        Route::get('/incidents/{incident}', [SupervisorIncidentController::class, 'show'])->whereNumber('incident')->name('incidents.show');
        Route::get('/incidents/{incident}/pdf', [SupervisorIncidentController::class, 'pdf'])->whereNumber('incident')->name('incidents.pdf');
        Route::get('/incidents/{incident}/print', [SupervisorIncidentController::class, 'print'])->whereNumber('incident')->name('incidents.print');
        Route::post('/incidents/{incident}/escalate', [SupervisorIncidentController::class, 'escalate'])->whereNumber('incident')->name('incidents.escalate');
        Route::post('/incidents/{incident}/resolve', [SupervisorIncidentController::class, 'resolve'])->whereNumber('incident')->name('incidents.resolve');
        Route::post('/incidents/{incident}/media', [SupervisorIncidentController::class, 'storeMedia'])->whereNumber('incident')->name('incidents.media.store');
        Route::delete('/incident-media/{media}', [SupervisorIncidentController::class, 'destroyMedia'])->name('incidents.media.destroy');

        // Patrols (Supervisor Improvement Plan, Phase 4.3). This surface reads
        // and launches only - it never records a scan. Submitting one stays on
        // the shared platform pipeline at POST /scan/checkpoint, which owns GPS
        // verification, the site lock and the scan tagging job.
        // /history is registered before /site/{site} so no path segment can be
        // mistaken for the site parameter.
        Route::get('/patrols', [SupervisorPatrolController::class, 'index'])->name('patrols.index');
        Route::get('/patrols/history', [SupervisorPatrolController::class, 'history'])->name('patrols.history');
        Route::get('/patrols/site/{site}', [SupervisorPatrolController::class, 'site'])->whereNumber('site')->name('patrols.site');

        // The legacy supervisor scanner entry point. The bespoke page it used to
        // render (`Supervisor/Scanner`) is retired in Phase 5 in favour of the
        // shared ScannerModal, so the name now lands on the patrol surface.
        Route::redirect('/scanner', '/supervisor/patrols')->name('scanner');

        // Assignments management (Supervisor) - legacy routes, use web.php routes instead
        // Route::get('/assignments', [SupervisorAssignmentController::class, 'index'])->name('assignments');
        // Route::post('/assignments/assign', [SupervisorAssignmentController::class, 'assign'])->name('assignments.assign');
        // Route::delete('/assignments/unassign/{id}', [SupervisorAssignmentController::class, 'unassign'])->name('assignments.unassign');

        // Attendance management
        Route::middleware(['permission:attendance.manage'])->group(function () {
            Route::post('/attendance/check-in', [SupervisorController::class, 'checkIn'])->name('attendance.check-in');
            Route::post('/attendance/check-out', [SupervisorController::class, 'checkOut'])->name('attendance.check-out');
            Route::post('/attendance/manual', [SupervisorController::class, 'manualAttendance'])->name('attendance.manual');
            Route::post('/attendance/bulk-check-in', [SupervisorController::class, 'bulkCheckIn'])->name('attendance.bulk-check-in');
            Route::post('/attendance/bulk-check-out', [SupervisorController::class, 'bulkCheckOut'])->name('attendance.bulk-check-out');
            // Scanner now uses shared /scan/* routes - see routes/modules/scan.php
            // Site QR scan (for attendance site-lock) - supports both route param and QR code lookup
            Route::post('/site/scan', [SiteScanController::class, 'scan'])->name('site.scan.qr');
            Route::get('/site/scan/{site}', [SiteScanController::class, 'scan'])->name('site.scan');
            Route::post('/site/clear', [SiteScanController::class, 'clearScan'])->name('site.clear');

            // Downs reporting
            Route::post('/downs', [DownReportController::class, 'store'])->name('downs.store');

            // Incentives - view my incentives
            Route::get('/incentives', [\App\Http\Controllers\Admin\IncentiveController::class, 'myIncentives'])->name('incentives.index');
            Route::get('/incentives/{record}', [\App\Http\Controllers\Admin\IncentiveController::class, 'showMyIncentive'])->name('incentives.show');
        });

    });

});

// Guards Management Routes
//
// `guards.index` (GET /guards) is deliberately NOT registered here. It is owned
// by `routes/web.php`, which points it at `Guards\DirectoryController@index`.
// The controller denies the client role while allowing other authenticated
// roles to use the read-only directory.
// A duplicate registration in this group was silently shadowed: Laravel keys
// its route collection by method+URI, so the later registration replaces the
// earlier one, and this group's `permission:guards.view` therefore never
// applied. It also pointed at an empty `Guards\GuardController` stub, which
// would have been a hard 500 had the shadowing ever been reversed.
// One route, one owner.
Route::middleware(['permission:guards.view'])->prefix('guards')->name('guards.')->group(function () {
    Route::get('/assignments', [AssignmentController::class, 'index'])->name('assignments');
    Route::get('/incidents', [IncidentController::class, 'index'])->name('incidents');
    Route::get('/calendar', [CalendarController::class, 'index'])->name('calendar');
    Route::get('/operations', [OperationsController::class, 'index'])->name('operations');
});

// Client Routes
Route::middleware(['permission:clients.view'])->prefix('clients')->name('clients.')->group(function () {
    Route::get('/', [ClientController::class, 'index'])->name('index');
});

// Report Routes
Route::middleware(['permission:reports.view'])->prefix('reports')->name('reports.')->group(function () {
    Route::get('/', [ReportController::class, 'index'])->name('index');
    Route::get('/activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs');
});

// HR Routes
Route::middleware(['permission:hr.leaves.view'])->prefix('hr')->name('hr.')->group(function () {
    Route::get('/leaves', [LeaveController::class, 'index'])->name('leaves');
    Route::get('/archived', [ArchivedController::class, 'index'])->name('archived');
});
