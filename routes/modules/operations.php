<?php

use Illuminate\Support\Facades\Route;

/**
 * Operations Module Routes
 * For operations_officer, operations_manager, and related roles
 * Provides view access to incentives and other operational data
 */

Route::middleware(['auth', 'role_or_permission:operations_officer|operations_manager|admin|super_admin|zone_commander'])->prefix('operations')->name('operations.')->group(function () {

    // Operations Dashboard - Field Operations Focus
    Route::get('/dashboard', [\App\Http\Controllers\ControlRoomDashboardController::class, 'index'])->name('dashboard');

    // Profile
    Route::get('/me', [\App\Http\Controllers\Profile\ProfileDashboardController::class, 'index'])->name('profile');

    // Incentives - View only access for operations team
    Route::prefix('incentives')->name('incentives.')->group(function () {
        Route::get('/', function () {
            return redirect()->route('control-room.incentives.index');
        })->name('index');

        Route::get('/entries', function () {
            return redirect()->route('control-room.incentives.entries');
        })->name('entries');

        Route::get('/supervisor', function () {
            return redirect()->route('control-room.incentives.supervisor');
        })->name('supervisor');
    });

    // Operational Reports.
    //
    // Operations does not own a report page (master item 2.4): it renders the
    // unified `Reports/Index` in `operations` mode, exactly how Control Room and
    // Zone Commander already reach it. `reports.index` is the canonical name;
    // `reports.attendance` and `reports.incidents` are kept as aliases of the
    // same action so the nav config, the Control Room dashboard quick actions and
    // any bookmark keep resolving. `reports.deployments` is gone - it rendered a
    // "coming soon" placeholder with nothing behind it.
    Route::prefix('reports')->name('reports.')->group(function () {
        $operationsReport = [\App\Http\Controllers\Operations\ReportController::class, 'index'];

        Route::get('/', $operationsReport)->name('index');
        Route::get('/attendance', $operationsReport)->name('attendance');
        Route::get('/incidents', $operationsReport)->name('incidents');
    });

    // Guard Management (view only for operations)
    Route::get('/guards', [\App\Http\Controllers\Operations\GuardController::class, 'index'])->name('guards.index');
    Route::get('/guards/{guard}/json', [\App\Http\Controllers\Operations\GuardController::class, 'showJson'])->whereNumber('guard')->name('guards.json');
    Route::get('/guards/{guard}', [\App\Http\Controllers\Operations\GuardController::class, 'show'])->name('guards.show');

    // Site Coverage
    Route::get('/coverage', [\App\Http\Controllers\Operations\CoverageController::class, 'index'])->name('coverage.index');
    Route::get('/coverage/sites', [\App\Http\Controllers\Operations\CoverageController::class, 'sites'])->name('coverage.sites');

    // Shift Overview
    Route::get('/shifts', [\App\Http\Controllers\Operations\ShiftController::class, 'index'])->name('shifts.index');
    Route::get('/shifts/{shift}', [\App\Http\Controllers\Operations\ShiftController::class, 'show'])->name('shifts.show');
});
