<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\SupervisorQRCodesController;

Route::middleware(['auth'])->group(function () {
    // Allow specific roles or users with permission (include admin role)
    Route::middleware(['role_or_permission:control_room_operator|operations_officer|supervisor|sergeant|admin|super_admin|zone_commander|control.dashboard.view'])->prefix('control-room')->name('control-room.')->group(function () {
		Route::get('/dashboard', [\App\Http\Controllers\ControlRoomDashboardController::class, 'index'])->name('dashboard');
		Route::get('/me', [\App\Http\Controllers\ControlRoom\ProfileController::class, 'index'])->name('profile');
		Route::get('/monitoring', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'index'])->name('monitoring');
		Route::get('/monitoring/data', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'data'])->name('monitoring.data');
		Route::get('/monitoring/events', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'events'])->name('monitoring.events');
		Route::get('/monitoring/guards', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'guards'])->name('monitoring.guards');
		Route::get('/monitoring/incidents', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'incidents'])->name('monitoring.incidents');
		Route::get('/monitoring/site/{site}', [\App\Http\Controllers\ControlRoom\MonitoringController::class, 'siteDetails'])->name('monitoring.site');
		// Zones Management
        Route::resource('zones', \App\Http\Controllers\ControlRoom\ZoneController::class)->only(['index','store','update','destroy']);
        Route::get('zones/{zone}/assign', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'assign'])->name('zones.assign');
        Route::post('zones/{zone}/assignments', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'storeAssignment'])->name('zones.assignments.store');
        Route::post('zones/{zone}/assignments/{assignment}/end', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'endAssignment'])->name('zones.assignments.end');
        Route::delete('zones/{zone}/assignments/{assignment}', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'unassign'])->name('zones.assignments.destroy');
		Route::get('zones/{zone}/reports', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'reports'])->name('zones.reports');
        Route::get('zones/{zone}/map', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'map'])->name('zones.map');
        Route::post('zones/recalculate-all', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'recalculateAll'])->name('zones.recalculate-all');
        Route::post('zones/{zone}/recalculate', [\App\Http\Controllers\ControlRoom\ZoneController::class, 'recalculate'])->name('zones.recalculate');
		Route::get('/settings', [\App\Http\Controllers\ControlRoom\SettingsController::class, 'index'])->name('settings');
		Route::post('/settings', [\App\Http\Controllers\ControlRoom\SettingsController::class, 'update'])->name('settings.update');
		
		// QR Code Management (Control Room - bulk generation)
		Route::prefix('qr-codes')->name('qr-codes.')->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])->group(function () {
			Route::get('/', [SupervisorQRCodesController::class, 'index'])->name('index');
			Route::get('/download-bulk', [SupervisorQRCodesController::class, 'downloadBulk'])->name('download-bulk');
			Route::get('/download-saved', [SupervisorQRCodesController::class, 'downloadSaved'])->name('download-saved');
			Route::get('/list-saved', [SupervisorQRCodesController::class, 'listSaved'])->name('list-saved');
		});

		// Checkpoint Management (with QR code generation)
		Route::prefix('checkpoints')->name('checkpoints.')->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'index'])->name('index');
			Route::post('/', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'store'])->name('store');
			Route::put('/{checkpoint}', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'update'])->name('update');
			Route::delete('/{checkpoint}', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'destroy'])->name('destroy');
			Route::get('/{checkpoint}/qr', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'qr'])->name('qr');
			Route::get('/{checkpoint}/qr-print', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'qrPrint'])->name('qr-print');
			Route::get('/bulk-print', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'bulkPrint'])->name('bulk-print');
			Route::get('/download-bulk', [\App\Http\Controllers\ControlRoom\CheckpointController::class, 'downloadBulk'])->name('download-bulk');
		});
		
		// Clients Management (view-only, assignments)
		Route::get('/clients', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'index'])->name('clients');
		Route::get('/clients/{client}', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'show'])->name('clients.show');
		Route::post('/clients/{client}/assign-guard', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'assignGuard'])->name('clients.assign-guard');
		Route::post('/clients/{client}/assign-supervisor', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'assignSupervisor'])->name('clients.assign-supervisor');
		Route::post('/clients/{client}/unassign-supervisor', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'unassignSupervisor'])->name('clients.unassign-supervisor');
		// End one guard's assignment to a site under this client. The control
		// room page assigns guards and removes them; the counterpart
		// `assignSergeant`/`unassignSergeant` actions this block used to carry
		// pointed at methods that exist nowhere in the codebase - the client
		// table has no sergeant column and the Admin module ships the same two
		// dead routes - so the cluster's page no longer offers a sergeant step.
		//
		// DELETE, not POST: ending an assignment is destructive, and the page
		// reaches it with `router.delete`. Registered as POST it answered every
		// removal with a 405. `zones.assignments.destroy` and
		// `shifts.unassign-guard` both spell it DELETE for the same reason.
		Route::delete('/clients/{client}/assignments/{assignment}/unassign', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'unassignGuard'])->name('clients.unassign-guard');
		// Lightweight JSON for active client sites (for assignment pickers)
		Route::get('/clients/sites/json', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'sitesJson'])->name('clients.sites.json');
		// Generate QR code for a specific client site (includes client name and GPS coords)
		Route::get('/clients/sites/{site}/qr-code', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'siteQr'])
			->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
			->name('clients.sites.qr');
		// Printable QR page with branding
		Route::get('/clients/sites/{site}/qr-print', [\App\Http\Controllers\ControlRoom\ClientsController::class, 'siteQrPrint'])
			->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
			->name('clients.sites.qr-print');

		// Incidents Management
		Route::get('incidents/{incident}/pdf', [\App\Http\Controllers\ControlRoom\IncidentController::class, 'pdf'])->name('incidents.pdf');
		Route::get('incidents/{incident}/print', [\App\Http\Controllers\ControlRoom\IncidentController::class, 'print'])->name('incidents.print');
		Route::resource('incidents', \App\Http\Controllers\ControlRoom\IncidentController::class);
		Route::post('incidents/{incident}/escalate', [\App\Http\Controllers\ControlRoom\IncidentController::class, 'escalate'])->name('incidents.escalate');
		Route::post('incidents/{incident}/resolve', [\App\Http\Controllers\ControlRoom\IncidentController::class, 'resolve'])->name('incidents.resolve');
		Route::post('incidents/{incident}/assign', [\App\Http\Controllers\ControlRoom\IncidentController::class, 'assign'])->name('incidents.assign');
		
		// Alerts Management
		Route::get('/alerts', [\App\Http\Controllers\ControlRoom\AlertController::class, 'index'])->name('alerts');
		Route::post('alerts/{alert}/acknowledge', [\App\Http\Controllers\ControlRoom\AlertController::class, 'acknowledge'])->name('alerts.acknowledge');
		Route::post('alerts/{alert}/resolve', [\App\Http\Controllers\ControlRoom\AlertController::class, 'resolve'])->name('alerts.resolve');
		Route::post('alerts/send-emergency', [\App\Http\Controllers\ControlRoom\AlertController::class, 'sendEmergency'])->name('alerts.send-emergency');
		
		// Shift Management
		Route::get('shifts/required-guards', [\App\Http\Controllers\ControlRoom\ShiftController::class, 'requiredGuards'])->name('shifts.required-guards');
		Route::resource('shifts', \App\Http\Controllers\ControlRoom\ShiftController::class);
		Route::get('shifts/{shift}/schedule', [\App\Http\Controllers\ControlRoom\ShiftController::class, 'schedule'])->name('shifts.schedule');
		Route::prefix('guard-shifts')->name('guard-shifts.')->middleware(['role_or_permission:control_room_operator|operations_officer|supervisor|sergeant|super_admin|zone_commander'])->group(function () {
			Route::get('/{shift}', [\App\Http\Controllers\ControlRoom\GuardShiftController::class, 'show'])->name('show');
			Route::put('/{shift}', [\App\Http\Controllers\ControlRoom\GuardShiftController::class, 'update'])->name('update');
			Route::post('/{shift}/cancel', [\App\Http\Controllers\ControlRoom\GuardShiftController::class, 'cancel'])->name('cancel');
			Route::post('/bulk', [\App\Http\Controllers\ControlRoom\GuardShiftController::class, 'bulk'])->name('bulk');
		});

		// Roster (Control Room manages guard off-days; holidays visible via events)
		Route::prefix('roster')->name('roster.')->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\RosterController::class, 'index'])->name('index');
			Route::get('/weekly', [\App\Http\Controllers\ControlRoom\RosterController::class, 'weekly'])->name('weekly');
			Route::get('/weekly/data', [\App\Http\Controllers\ControlRoom\RosterController::class, 'weeklyData'])->name('weekly.data');
			Route::get('/weekly/plan', [\App\Http\Controllers\ControlRoom\RosterController::class, 'weeklyPlan'])->name('weekly.plan');

			// Bulk rota-template + exception controls (for weekly planner UI)
			Route::post('/bulk-apply-template', [\App\Http\Controllers\ControlRoom\RosterController::class, 'bulkApplyRotaTemplate'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('bulk.apply-template');
			Route::post('/bulk-preview-template', [\App\Http\Controllers\ControlRoom\RosterController::class, 'bulkPreviewRotaTemplate'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('bulk.preview-template');
			Route::post('/bulk-upsert-exceptions', [\App\Http\Controllers\ControlRoom\RosterController::class, 'bulkUpsertRotaExceptions'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('bulk.upsert-exceptions');
			Route::post('/bulk-clear-exceptions', [\App\Http\Controllers\ControlRoom\RosterController::class, 'bulkClearRotaExceptions'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('bulk.clear-exceptions');

			Route::post('/weekly/plan/entry', [\App\Http\Controllers\ControlRoom\RosterController::class, 'upsertWeeklyPlanEntry'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('weekly.plan.entry');
			Route::post('/weekly/plan/save', [\App\Http\Controllers\ControlRoom\RosterController::class, 'saveWeeklyPlanDraft'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('weekly.plan.save');
			Route::post('/weekly/plan/publish', [\App\Http\Controllers\ControlRoom\RosterController::class, 'publishWeeklyPlan'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('weekly.plan.publish');
			Route::post('/manual-shifts/upsert', [\App\Http\Controllers\ControlRoom\RosterController::class, 'upsertManualShift'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('manual-shifts.upsert');
			Route::post('/manual-shifts/delete', [\App\Http\Controllers\ControlRoom\RosterController::class, 'deleteManualShift'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('manual-shifts.delete');
			Route::post('/weekly/reuse', [\App\Http\Controllers\ControlRoom\RosterController::class, 'reuseWeeklyRelief'])->name('weekly.reuse');
			Route::get('/events', [\App\Http\Controllers\HR\LeaveController::class, 'events'])->name('events');
			Route::post('/off-days', [\App\Http\Controllers\HR\LeaveController::class, 'storeOffDay'])->name('off-days.store');
			Route::put('/off-days/{offDay}', [\App\Http\Controllers\HR\LeaveController::class, 'updateOffDay'])->name('off-days.update');
			Route::delete('/off-days/{offDay}', [\App\Http\Controllers\HR\LeaveController::class, 'destroyOffDay'])->name('off-days.destroy');
			Route::post('/generate-shifts', [\App\Http\Controllers\ControlRoom\RosterController::class, 'generateShifts'])->name('generate-shifts');
			Route::post('/relief', [\App\Http\Controllers\ControlRoom\RosterController::class, 'assignRelief'])->name('relief.assign');
			Route::post('/relief/bulk', [\App\Http\Controllers\ControlRoom\RosterController::class, 'assignReliefBulk'])->name('relief.assign-bulk');
			Route::post('/relief/delete', [\App\Http\Controllers\ControlRoom\RosterController::class, 'deleteRelief'])->name('relief.delete');
			Route::post('/off-days/bulk', [\App\Http\Controllers\ControlRoom\RosterController::class, 'offDaysBulk'])->name('off-days.bulk');
			Route::post('/manual-entry', [\App\Http\Controllers\ControlRoom\RosterController::class, 'manualEntry'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('manual-entry');
			Route::post('/manual-entry-bulk', [\App\Http\Controllers\ControlRoom\RosterController::class, 'manualEntryBulk'])
				->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])
				->name('manual-entry-bulk');

			// Relief bundles (6 sites + 1 reliever)
			Route::get('/bundles', [\App\Http\Controllers\ControlRoom\RosterController::class, 'bundles'])->name('bundles');
			Route::post('/bundles', [\App\Http\Controllers\ControlRoom\RosterController::class, 'storeBundle'])->name('bundles.store');
			Route::put('/bundles/{bundle}', [\App\Http\Controllers\ControlRoom\RosterController::class, 'updateBundle'])->name('bundles.update');
			Route::delete('/bundles/{bundle}', [\App\Http\Controllers\ControlRoom\RosterController::class, 'destroyBundle'])->name('bundles.destroy');
			Route::post('/bundles/{bundle}/apply-week', [\App\Http\Controllers\ControlRoom\RosterController::class, 'applyBundleWeek'])->name('bundles.apply-week');
		});
		
		        // Control Room specific management routes (decoupled from Supervisor controllers)
        Route::get('/guards', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'index'])->name('guards');
        // Guard management (create/update/delete), assignments and exports in Control Room
        Route::prefix('guards')->name('guards.')->group(function () {
            Route::get('/export', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'export'])->name('export');
            Route::get('/bulk-import-template', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'bulkImportTemplate'])->name('bulk-import-template');
            Route::post('/bulk-import', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'bulkImport'])->name('bulk-import');
            Route::get('/search', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'search'])->name('search');
            Route::get('/{guard}/json', [\App\Http\Controllers\ControlRoom\GuardsController::class, 'showJson'])->name('json');
            Route::post('/', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'store'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('store');
            Route::put('/{guard}', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'update'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('update');
            Route::delete('/{guard}', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'destroy'])
                ->middleware(['role_or_permission:operations_officer|super_admin'])
                ->name('destroy');
            Route::post('/assign-supervisor', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'assignSupervisor'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('assign-supervisor');
            Route::post('/unassign-supervisor', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'unassignSupervisor'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('unassign-supervisor');
            Route::post('/assign-site', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'assignToSite'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('assign-site');
            Route::post('/unassign-site', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'unassignFromSite'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('unassign-site');

            // Status actions - allow control room operators as well
            Route::post('/{guard}/suspend', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'suspend'])
                ->middleware(['role_or_permission:operations_officer|hr|hr_manager|super_admin|zone_commander|control_room_operator'])
                ->name('suspend');
            Route::post('/{guard}/reinstate', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'reinstate'])
                ->middleware(['role_or_permission:operations_officer|hr|hr_manager|super_admin|zone_commander|control_room_operator'])
                ->name('reinstate');
            Route::post('/{guard}/dismiss', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'dismiss'])
                ->middleware(['role_or_permission:operations_officer|hr|hr_manager|super_admin|zone_commander|control_room_operator'])
                ->name('dismiss');
            Route::post('/{guard}/resign', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'resign'])
                ->middleware(['role_or_permission:operations_officer|hr|hr_manager|super_admin|zone_commander|control_room_operator'])
                ->name('resign');
            Route::post('/{guard}/abscond', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'abscond'])
                ->middleware(['role_or_permission:operations_officer|hr|hr_manager|super_admin|zone_commander|control_room_operator'])
                ->name('abscond');
            // Compliance update
            Route::post('/{guard}/compliance', [\App\Http\Controllers\ControlRoom\GuardManageController::class, 'updateCompliance'])
                ->middleware(['role_or_permission:operations_officer|control_room_operator|super_admin'])
                ->name('compliance');
        });
		Route::get('/assignments', [\App\Http\Controllers\ControlRoom\AssignmentsController::class, 'index'])->name('assignments.index');
		Route::get('/reports', [\App\Http\Controllers\ControlRoom\ReportsController::class, 'index'])->name('reports');

		// Assistive component to append to Zone Commander activities
		Route::get('/assist/zone-commander', [\App\Http\Controllers\ControlRoom\AssistZoneCommanderController::class, 'index'])->name('assist.zone-commander');
		
		// Camera Management
		// `{camera}` is constrained to digits on every camera route because the
		// NVR/DVR routes share this prefix: `cameras/nvrs` (the device list) and
		// `cameras/nvrs/{nvr}` (one device). This resource is registered first, so
		// `GET cameras/{camera}` matched `cameras/nvrs`, tried to bind a camera
		// called "nvrs" and answered 404 - the device list was unreachable. The
		// scan-tags group below pins `{scanTag}` the same way, for the same reason.
		Route::resource('cameras', \App\Http\Controllers\ControlRoom\CameraController::class)->only(['index','store','show','update','destroy'])->where(['camera' => '[0-9]+']);
		Route::get('cameras/{camera}/recordings', [\App\Http\Controllers\ControlRoom\CameraController::class, 'getRecordings'])->name('cameras.recordings.index')->whereNumber('camera');
		Route::get('recordings/{recording}/download', [\App\Http\Controllers\ControlRoom\CameraController::class, 'downloadRecording'])->name('cameras.recordings.download');
		Route::post('cameras/{camera}/alerts/{alert}/acknowledge', [\App\Http\Controllers\ControlRoom\CameraController::class, 'acknowledgeAlert'])->name('cameras.alerts.acknowledge')->whereNumber('camera');
		Route::post('cameras/{camera}/alerts/{alert}/resolve', [\App\Http\Controllers\ControlRoom\CameraController::class, 'resolveAlert'])->name('cameras.alerts.resolve')->whereNumber('camera');
		Route::post('cameras/{camera}/test', [\App\Http\Controllers\ControlRoom\CameraController::class, 'testConnection'])->name('cameras.test')->whereNumber('camera');
		Route::post('cameras/{camera}/restart', [\App\Http\Controllers\ControlRoom\CameraController::class, 'restart'])->name('cameras.restart')->whereNumber('camera');
		
		// NVR/DVR Device Management
		Route::prefix('cameras/nvrs')->name('cameras.nvrs.')->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'index'])->name('index');
			Route::post('/', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'store'])->name('store');
			Route::get('/{nvr}', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'show'])->name('show');
			Route::put('/{nvr}', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'update'])->name('update');
			Route::delete('/{nvr}', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'destroy'])->name('destroy');
			Route::post('/{nvr}/test', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'testConnection'])->name('test');
			Route::post('/{nvr}/import', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'importCameras'])->name('import');
			Route::post('/{nvr}/sync', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'syncAllChannels'])->name('sync');
			Route::get('/{nvr}/channels', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'getAvailableChannels'])->name('channels');
			Route::post('/{nvr}/quick-import', [\App\Http\Controllers\ControlRoom\NvrDeviceController::class, 'quickImport'])->name('quick-import');
		});
		
		// Flags Management
		Route::resource('flags', \App\Http\Controllers\ControlRoom\FlagController::class);
		Route::post('flags/{flag}/acknowledge', [\App\Http\Controllers\ControlRoom\FlagController::class, 'acknowledge'])->name('flags.acknowledge');
		Route::post('flags/{flag}/resolve', [\App\Http\Controllers\ControlRoom\FlagController::class, 'resolve'])->name('flags.resolve');
		Route::post('flags/{flag}/escalate', [\App\Http\Controllers\ControlRoom\FlagController::class, 'escalate'])->name('flags.escalate');
		
		// Tickets Management
		Route::resource('tickets', \App\Http\Controllers\ControlRoom\TicketController::class);
		Route::post('tickets/{ticket}/comments', [\App\Http\Controllers\ControlRoom\TicketController::class, 'addComment'])->name('tickets.comments.store');
		Route::post('tickets/{ticket}/assign', [\App\Http\Controllers\ControlRoom\TicketController::class, 'assign'])->name('tickets.assign');
		Route::post('tickets/{ticket}/close', [\App\Http\Controllers\ControlRoom\TicketController::class, 'close'])->name('tickets.close');
		Route::post('tickets/{ticket}/reopen', [\App\Http\Controllers\ControlRoom\TicketController::class, 'reopen'])->name('tickets.reopen');

		// Vehicle Dispatches
		Route::prefix('dispatches')->name('dispatches.')->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\VehicleDispatchController::class, 'index'])->name('index');
			Route::post('/', [\App\Http\Controllers\ControlRoom\VehicleDispatchController::class, 'store'])->name('store');
			Route::post('/{dispatch}/return', [\App\Http\Controllers\ControlRoom\VehicleDispatchController::class, 'returnVehicle'])->name('return');
		});
		
		// Downs
		Route::get('/downs', [\App\Http\Controllers\ControlRoom\DownController::class, 'index'])->name('downs.index');
		Route::post('/downs', [\App\Http\Controllers\ControlRoom\DownController::class, 'store'])->name('downs.store');
		Route::get('/downs/{down}', [\App\Http\Controllers\ControlRoom\DownController::class, 'show'])->name('downs.show');
		Route::get('/downs/{down}/edit', [\App\Http\Controllers\ControlRoom\DownController::class, 'edit'])->name('downs.edit');
		Route::put('/downs/{down}', [\App\Http\Controllers\ControlRoom\DownController::class, 'update'])->name('downs.update');
		Route::delete('/downs/{down}', [\App\Http\Controllers\ControlRoom\DownController::class, 'destroy'])->name('downs.destroy');
		Route::post('/downs/{down}/escalate', [\App\Http\Controllers\ControlRoom\DownController::class, 'escalate'])->name('downs.escalate');
		Route::post('/downs/{down}/resolve', [\App\Http\Controllers\ControlRoom\DownController::class, 'resolveWithIncentive'])->name('downs.resolve');
		Route::post('/downs/{down}/resolve-basic', [\App\Http\Controllers\ControlRoom\DownController::class, 'resolve'])->name('downs.resolve.basic');
		Route::post('/downs/{down}/abscond', [\App\Http\Controllers\ControlRoom\DownController::class, 'abscond'])->name('downs.abscond');

		// Scan Tags - the grouped-by-site live view, the searchable history, a
		// single-site timeline, a JSON detail/summary and a filtered CSV export.
		//
		// Registered here rather than in web.php so a control_room_operator can
		// reach it: the web.php entry point sits in the zone-commander group and
		// its `role:zone_commander` 403s every other role.
		//
		// Legacy name alias for `control-room.scan-tags`, the name this page
		// was reached by before the group below existed.
		//
		// It cannot be a second route on `GET control-room/scan-tags` next to
		// `scan-tags.index`: Laravel keys its RouteCollection by
		// method+domain+URI, so the later registration evicts the earlier one
		// from the table, and `refreshNameLookups()` then drops the evicted
		// route's name with it. That is exactly how `control-room.scan-tags`
		// came to report MISSING while only `.index` survived. The alias
		// therefore owns a distinct URI and 302s to the canonical page with
		// its filters intact, so an old bookmark or stale link still lands on
		// the right view.
		Route::get('/scan-tags/legacy', fn () => redirect()->route(
			'control-room.scan-tags.index',
			request()->query(),
		))->name('scan-tags');

		Route::prefix('scan-tags')->name('scan-tags.')->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'index'])->name('index');
			Route::get('/history', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'history'])->name('history');
			Route::get('/sites/{site}', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'site'])->name('site');
			Route::get('/summary', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'summary'])->name('summary');
			Route::get('/export', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'export'])->name('export');
			// Last, and numeric-only, so /history, /summary and /export are
			// never swallowed by the detail route.
			Route::get('/{scanTag}', [\App\Http\Controllers\ControlRoom\ScanTagController::class, 'show'])
				->whereNumber('scanTag')
				->name('show');
		});

		// Live Monitoring
		Route::get('/live/scans', [\App\Http\Controllers\ControlRoom\LiveMonitoringController::class, 'getRecentScans'])->name('live.scans');
		Route::get('/live/attendance', [\App\Http\Controllers\ControlRoom\LiveMonitoringController::class, 'getRecentAttendance'])->name('live.attendance');
		Route::get('/live/stats', [\App\Http\Controllers\ControlRoom\LiveMonitoringController::class, 'getLiveStats'])->name('live.stats');
		Route::get('/live/locations', [\App\Http\Controllers\ControlRoom\LiveMonitoringController::class, 'getGuardLocations'])->name('live.locations');
		Route::get('/live/alerts', [\App\Http\Controllers\ControlRoom\LiveMonitoringController::class, 'getAttendanceAlerts'])->name('live.alerts');

		// GPS mismatch incidents log
		Route::get('/gps-mismatch-incidents', [\App\Http\Controllers\ControlRoom\GPSMismatchIncidentController::class, 'index'])
			->name('gps-mismatch-incidents.index');

		// Operations Dashboard Live Data Endpoints
		Route::prefix('operations-data')->name('operations-data.')->middleware(['role_or_permission:control_room_operator|operations_officer|operations_manager|super_admin'])->group(function () {
			Route::get('/qr-scans', [\App\Http\Controllers\ControlRoomDashboardController::class, 'getQrScansData'])->name('qr-scans');
			Route::get('/qr-scans/{scanId}', [\App\Http\Controllers\ControlRoomDashboardController::class, 'getQrScanDetail'])->name('qr-scan-detail');
			Route::get('/checkpoints/{checkpointId}/scans', [\App\Http\Controllers\ControlRoomDashboardController::class, 'getCheckpointScanHistory'])->name('checkpoint-scans');
			Route::get('/checkpoints/{checkpointId}/info', [\App\Http\Controllers\ControlRoomDashboardController::class, 'getCheckpointInfo'])->name('checkpoint-info');
			Route::get('/dashboard-stats', [\App\Http\Controllers\ControlRoomDashboardController::class, 'getLiveStats'])->name('dashboard-stats');
		});

		Route::prefix('attendance')->name('attendance.')->middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'index'])->name('index');
			Route::get('/{attendance}/edit', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'edit'])->name('edit');
			Route::put('/{attendance}', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'update'])->name('update');
			Route::post('/mark-present', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'markPresent'])->name('mark-present');
			Route::post('/mark-absent', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'markAbsent'])->name('mark-absent');
			Route::post('/mark-covered', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'markCovered'])->name('mark-covered');
			Route::post('/check-out', [\App\Http\Controllers\ControlRoom\AttendanceController::class, 'checkOut'])->name('check-out');
		});

		// Public Intake Triage
		Route::prefix('triage')->name('triage.')->group(function () {
			Route::get('/intakes', [\App\Http\Controllers\ControlRoom\PublicIntakeTriageController::class, 'index'])->name('intakes.index');
			Route::get('/intakes/{intake}', [\App\Http\Controllers\ControlRoom\PublicIntakeTriageController::class, 'show'])->name('intakes.show');
			Route::post('/intakes/{intake}/convert', [\App\Http\Controllers\ControlRoom\PublicIntakeTriageController::class, 'convert'])->name('intakes.convert');
		});

		// Incentives - View only access for control room and operations
		Route::prefix('incentives')->name('incentives.')->middleware(['role_or_permission:control_room_operator|operations_officer|admin|super_admin|zone_commander'])->group(function () {
			Route::get('/', [\App\Http\Controllers\ControlRoom\IncentiveViewController::class, 'index'])->name('index');
			Route::get('/entries', [\App\Http\Controllers\ControlRoom\IncentiveViewController::class, 'entries'])->name('entries');
			Route::get('/supervisor-incentives', [\App\Http\Controllers\ControlRoom\IncentiveViewController::class, 'supervisorIncentives'])->name('supervisor');
			
			// Supervisor Balance Tracking
			Route::get('/my-balance', [\App\Http\Controllers\ControlRoom\SupervisorIncentiveBalanceController::class, 'myBalance'])->name('my-balance');
			Route::get('/supervisor-balances', [\App\Http\Controllers\ControlRoom\SupervisorIncentiveBalanceController::class, 'index'])->name('supervisor-balances.index');
		});

		// Support Chats - Human agent management for AI assistant transfers
		Route::prefix('chats')->name('chats.')->middleware(['role_or_permission:control_room_operator|admin|super_admin'])->group(function () {
			Route::get('/', fn() => Inertia::render('ControlRoom/Chats'))->name('index');
		});
	});
});
// ---------------------------------------------------------------------------
// Standing shift patterns - the roster the schedule builds itself
// ---------------------------------------------------------------------------
// The surface that removes the weekly chore: a guard's shift pattern is set
// once, and `GuardShiftScheduler` materialises the roster from it for a horizon.
// Registered as its own group with the same role middleware as the roster group
// above, so the roles that reach `control-room.roster.index` reach its patterns.
Route::middleware([
    'auth',
    'role_or_permission:control_room_operator|operations_officer|supervisor|sergeant|admin|super_admin|zone_commander|control.dashboard.view',
])->prefix('control-room/roster/patterns')->name('control-room.roster.patterns.')->group(function () {
    Route::get('/', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'index'])->name('index');
    Route::get('/availability', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'availability'])->name('availability');

    Route::middleware(['role_or_permission:control_room_operator|operations_officer|super_admin'])->group(function () {
        Route::post('/', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'store'])->name('store');
        Route::put('/{pattern}', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'update'])->name('update');
        Route::delete('/{pattern}', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'destroy'])->name('destroy');
        Route::post('/materialise', [\App\Http\Controllers\ControlRoom\GuardShiftPatternController::class, 'materialise'])->name('materialise');
    });
});
