<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ReportsController;

// Unified report generator.
//
// Authorization: every role that renders the unified Reports page must be able
// to POST here — supervisors/sergeants (dashboard mode), control-room operators,
// zone commanders, finance officers, business development and admins all expose
// the generator UI. super_admin bypasses the role check inside RoleMiddleware.
//
// Naming: the GET route is deliberately named `reports.unified` instead of
// `reports.index` because `reports.index` is also registered by the guards
// module (activity-logs group) and the admin module; last-registration-wins
// made bare references resolve unpredictably.
Route::middleware(['auth', 'role:supervisor,sergeant,control_room_operator,zone_commander,admin,finance_officer,business_dev,business_development,bdo'])->group(function () {
    Route::get('reports', [ReportsController::class, 'index'])->name('reports.unified');
    Route::post('reports/generate', [ReportsController::class, 'generate'])->name('reports.generate');
});
