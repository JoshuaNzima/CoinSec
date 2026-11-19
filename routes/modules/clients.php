<?php

use App\Http\Controllers\Client\DashboardController;
use App\Http\Controllers\Client\PortalController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'role:client'])->prefix('client')->name('client.')->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/sites', [PortalController::class, 'sites'])->name('sites');
    Route::get('/reports', [PortalController::class, 'reports'])->name('reports');
    Route::get('/invoices', [PortalController::class, 'invoices'])->name('invoices');
    Route::post('/invoices/checkout-params', [PortalController::class, 'getCheckoutParams'])->name('invoices.checkout-params');
    Route::get('/invoices/payment-callback', [PortalController::class, 'paymentCallback'])->name('invoices.payment-callback');
    Route::post('/invoices/payment-intent', [PortalController::class, 'manualPaymentIntent'])->name('invoices.payment-intent');
    Route::get('/guards', [PortalController::class, 'guards'])->name('guards');
    Route::get('/profile', [PortalController::class, 'profile'])->name('profile');
    Route::put('/profile', [PortalController::class, 'updateProfile'])->name('profile.update');
    Route::put('/profile/password', [PortalController::class, 'updatePassword'])->name('profile.password');
    Route::get('/settings', [PortalController::class, 'settings'])->name('settings');
    Route::put('/settings', [PortalController::class, 'updateSettings'])->name('settings.update');
    Route::get('/support', [PortalController::class, 'support'])->name('support');
    Route::post('/support', [PortalController::class, 'storeTicket'])->name('support.store');
    Route::get('/support/{ticket}', [PortalController::class, 'showTicket'])->name('support.show');
    Route::post('/support/{ticket}/reply', [PortalController::class, 'replyTicket'])->name('support.reply');
});
