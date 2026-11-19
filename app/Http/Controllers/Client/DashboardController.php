<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Http\Resources\ClientContractResource;
use App\Models\ClientContract;
use App\Models\ClientPayment;
use App\Models\ControlRoomSetting;
use App\Models\Guards\Client;
use App\Models\Guards\Attendance;
use App\Models\Incident;
use App\Models\Invoice;
use App\Models\LoyaltyReward;
use App\Models\User;
use App\Models\Zone;
use App\Services\Client\ClientScopingService;
use App\Services\LoyaltyPointsService;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index(): \Inertia\Response
    {
        $user = auth()->user();
        $scoping = app(ClientScopingService::class);

        // Get client's linked clients (a user can be linked to multiple clients)
        $linkedClientIds = $scoping->getClientIds($user);

        // If no linked clients, show empty dashboard
        if ($linkedClientIds->isEmpty()) {
        return Inertia::render('Client/Dashboard', [
            'client' => null,
            'stats' => [
                'activeSites' => 0,
                'totalGuards' => 0,
                'guardsOnDuty' => 0,
                'monthlyReports' => 0,
                'activeAlerts' => 0,
            ],
            'sites' => [],
            'recentIncidents' => [],
            'invoices' => [],
            'contractStatus' => null,
            'guardsOnDuty' => [],
            'activityFeed' => [],
            'notifications' => [],
        ]);
        }

        // Load primary client (first linked client for now)
        $client = $scoping->getPrimaryClient($user);

        // Get all client site IDs
        $siteIds = $client->sites->pluck('id');

        // Count active guards across all sites
        $activeGuards = DB::table('guard_assignments')
            ->whereIn('client_site_id', $siteIds)
            ->where('is_active', true)
            ->where('start_date', '<=', today())
            ->where(function ($q) {
                $q->whereNull('end_date')
                    ->orWhere('end_date', '>=', today());
            })
            ->distinct('guard_id')
            ->count('guard_id');

        // Get guards currently on duty (checked in today, not checked out)
        $guardsOnDuty = Attendance::with(['guardRelation:id,name,phone,position', 'clientSite:id,name'])
            ->whereIn('client_site_id', $siteIds)
            ->whereDate('date', today())
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->get()
            ->map(fn($att) => [
                'id' => $att->id,
                'guard_id' => $att->guard_id,
                'guard_name' => $att->guardRelation?->name,
                'guard_phone' => $att->guardRelation?->phone,
                'position' => $att->guardRelation?->position,
                'site_id' => $att->client_site_id,
                'site_name' => $att->clientSite?->name,
                'check_in_time' => $att->check_in_time?->toISOString(),
                'status' => $att->status,
                'hours_worked' => $att->hours_worked,
            ]);

        // Get monthly incident count
        $monthlyIncidents = Incident::whereIn('client_site_id', $siteIds)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->count();

        // Get active/open incidents count
        $activeAlerts = Incident::whereIn('client_site_id', $siteIds)
            ->where('status', 'open')
            ->count();

        // Get recent incidents (last 5)
        $recentIncidents = Incident::with(['clientSite:id,name', 'guardRelation:id,name'])
            ->whereIn('client_site_id', $siteIds)
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get(['id', 'title', 'type', 'severity', 'status', 'client_site_id', 'guard_id', 'created_at']);

        // Get recent invoices for this client
        $invoices = Invoice::where('client_id', $client->id)
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get(['id', 'invoice_number', 'total_amount', 'status', 'due_date', 'billing_month', 'billing_year']);

        // Build activity feed (recent attendance + incidents)
        $activityFeed = collect();

        // Recent check-ins
        $recentAttendance = Attendance::with(['guardRelation:id,name', 'clientSite:id,name'])
            ->whereIn('client_site_id', $siteIds)
            ->whereNotNull('check_in_time')
            ->orderBy('check_in_time', 'desc')
            ->limit(10)
            ->get();

        foreach ($recentAttendance as $att) {
            $activityFeed->push([
                'id' => 'att_' . $att->id,
                'type' => 'check_in',
                'title' => $att->check_out_time ? 'Shift Completed' : 'Checked In',
                'description' => $att->guardRelation?->name . ' at ' . $att->clientSite?->name,
                'timestamp' => ($att->check_out_time ?? $att->check_in_time)?->toISOString(),
                'icon' => $att->check_out_time ? 'LogOut' : 'LogIn',
                'color' => $att->check_out_time ? 'blue' : 'green',
            ]);
        }

        // Recent incidents
        foreach ($recentIncidents as $incident) {
            $activityFeed->push([
                'id' => 'inc_' . $incident->id,
                'type' => 'incident',
                'title' => $incident->title,
                'description' => $incident->clientSite?->name . ' - ' . ucfirst($incident->severity),
                'timestamp' => $incident->created_at->toISOString(),
                'icon' => 'AlertTriangle',
                'color' => $incident->severity === 'critical' ? 'red' : 'amber',
            ]);
        }

        // Sort by timestamp
        $activityFeed = $activityFeed->sortByDesc('timestamp')->take(15)->values();

        // Build notifications
        $notifications = collect();

        // Contract expiry notification
        $contractStatus = $this->getContractStatus($client);
        if ($contractStatus['status'] === 'expiring' || $contractStatus['status'] === 'expired') {
            $notifications->push([
                'id' => 'contract',
                'type' => 'warning',
                'title' => 'Contract ' . ($contractStatus['status'] === 'expired' ? 'Expired' : 'Expiring Soon'),
                'message' => $contractStatus['message'],
                'icon' => 'FileWarning',
                'action_url' => route('client.invoices'),
            ]);
        }

        // Overdue invoices
        $overdueInvoices = Invoice::where('client_id', $client->id)
            ->where('status', 'overdue')
            ->count();
        if ($overdueInvoices > 0) {
            $notifications->push([
                'id' => 'overdue',
                'type' => 'error',
                'title' => 'Overdue Invoices',
                'message' => "You have {$overdueInvoices} overdue invoice(s)",
                'icon' => 'CreditCard',
                'action_url' => route('client.invoices'),
            ]);
        }

        // Open incidents
        if ($activeAlerts > 0) {
            $notifications->push([
                'id' => 'incidents',
                'type' => 'warning',
                'title' => 'Open Incidents',
                'message' => "{$activeAlerts} unresolved incident(s) require attention",
                'icon' => 'AlertCircle',
                'action_url' => route('client.reports'),
            ]);
        }

        // Payment summary for current year
        $paymentSummary = $client->getPaymentSummary(now()->year);

        // Add payment overdue notification
        if ($paymentSummary && $paymentSummary['is_overdue']) {
            $notifications->push([
                'id' => 'payment',
                'type' => 'error',
                'title' => 'Payment Overdue',
                'message' => 'Outstanding balance: ' . number_format($paymentSummary['outstanding_amount'], 2) . ' MWK',
                'icon' => 'Wallet',
                'action_url' => route('client.invoices'),
            ]);
        }

        // ── 5.1: Track first login ──────────────────────────────────
        $isFirstLogin = false;
        if (!$user->first_login_at) {
            $user->first_login_at = now();
            $user->save();
            $isFirstLogin = true;
        }

        // ── 5.1: Fetch welcome message (admin-configurable) ──────────
        $welcomeMessage = ControlRoomSetting::where('key', 'client_welcome_message')->value('value');
        $welcomeMessage = is_string($welcomeMessage) ? json_decode($welcomeMessage) : $welcomeMessage;

        // ── 5.4: Bank details from system settings ─────────────────
        $bankDetails = $this->getBankDetails();

        // ── 5.4: Recent payment history ─────────────────────────────
        $recentPayments = $this->getRecentPayments($client->id);

        // ── 5.3: Important contacts ─────────────────────────────────
        $importantContacts = $this->getImportantContacts($client, $siteIds);

        // ── 5.2: Client contract data ──────────────────────────────
        $clientContract = $this->getClientContractData($client->id);

        // ── 1.1: Loyalty points summary ────────────────────────────
        $loyaltySummary = LoyaltyPointsService::isLoyaltyEnabled()
            ? LoyaltyPointsService::getClientSummary($client)
            : null;

        // Available rewards for the dashboard redeem modal (only when loyalty is on)
        $loyaltyRewards = $loyaltySummary
            ? LoyaltyReward::available()->ordered()->get()->map(fn ($reward) => [
                'id' => $reward->id,
                'name' => $reward->name,
                'description' => $reward->description,
                'type' => $reward->type,
                'points_required' => $reward->points_required,
                'value' => $reward->value,
                'unit' => $reward->unit,
                'quantity_available' => $reward->quantity_available,
                'quantity_redeemed' => $reward->quantity_redeemed,
                'is_limited' => $reward->is_limited,
                'requires_approval' => $reward->requires_approval,
                'is_active' => $reward->is_active,
                'remaining_quantity' => $reward->getRemainingQuantity(),
                'can_redeem' => $loyaltySummary['available_points'] >= $reward->points_required,
            ])
            : [];

        return Inertia::render('Client/Dashboard', [
            'client' => [
                'id' => $client->id,
                'name' => $client->name,
                'contact_person' => $client->contact_person,
                'email' => $client->email,
                'phone' => $client->phone,
                'contract_start_date' => $client->contract_start_date?->toDateString(),
                'contract_end_date' => $client->contract_end_date?->toDateString(),
                'monthly_rate' => $client->getMonthlyDueAmount(),
                'status' => $client->status,
                'supervisor_name' => $client->supervisor?->name,
            ],
            'stats' => [
                'activeSites' => $client->sites->count(),
                'totalGuards' => $activeGuards,
                'guardsOnDuty' => $guardsOnDuty->count(),
                'monthlyReports' => $monthlyIncidents,
                'activeAlerts' => $activeAlerts,
            ],
            'sites' => $client->sites->map(fn($site) => [
                'id' => $site->id,
                'name' => $site->name,
                'address' => $site->address,
                'contact_person' => $site->contact_person,
                'phone' => $site->phone,
                'required_guards' => $site->required_guards,
                'status' => $site->status,
                'site_type' => $site->site_type,
            ]),
            'recentIncidents' => $recentIncidents->map(fn($incident) => [
                'id' => $incident->id,
                'title' => $incident->title,
                'type' => $incident->type,
                'severity' => $incident->severity,
                'status' => $incident->status,
                'site_name' => $incident->clientSite?->name,
                'guard_name' => $incident->guardRelation?->name,
                'created_at' => $incident->created_at->toISOString(),
            ]),
            'invoices' => $invoices->map(fn($invoice) => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'total_amount' => $invoice->total_amount,
                'status' => $invoice->status,
                'due_date' => $invoice->due_date?->toDateString(),
                'billing_period' => $invoice->billing_month
                    ? now()->month($invoice->billing_month)->format('F Y')
                    : null,
            ]),
            'contractStatus' => $contractStatus,
            'paymentSummary' => $paymentSummary,
            'isFirstLogin' => $isFirstLogin,
            'welcomeMessage' => $welcomeMessage,
            'bankDetails' => $bankDetails,
            'recentPayments' => $recentPayments,
            'importantContacts' => $importantContacts,
            'clientContract' => $clientContract,
            'guardsOnDuty' => $guardsOnDuty,
            'activityFeed' => $activityFeed,
            'notifications' => $notifications,
            'loyaltyEnabled' => LoyaltyPointsService::isLoyaltyEnabled(),
            'loyaltySummary' => $loyaltySummary,
            'loyaltyRewards' => $loyaltyRewards,
        ]);
    }


    /**
     * 5.4 — Fetch bank details from ControlRoomSetting.
     */

    private function getBankDetails(): ?array
    {
        $bankName = ControlRoomSetting::where('key', 'company_bank_name')->value('value');
        $accountNumber = ControlRoomSetting::where('key', 'company_bank_account_number')->value('value');
        $branch = ControlRoomSetting::where('key', 'company_bank_branch')->value('value');
        $swiftCode = ControlRoomSetting::where('key', 'company_bank_swift')->value('value');

        // Decode JSON values
        $bankName = is_string($bankName) ? json_decode($bankName) : $bankName;
        $accountNumber = is_string($accountNumber) ? json_decode($accountNumber) : $accountNumber;
        $branch = is_string($branch) ? json_decode($branch) : $branch;
        $swiftCode = is_string($swiftCode) ? json_decode($swiftCode) : $swiftCode;

        if (!$bankName && !$accountNumber && !$branch && !$swiftCode) {
            return null;
        }

        return [
            'bank_name' => $bankName ?? 'National Bank of Malawi',
            'account_number' => $accountNumber ?? '1000000000',
            'branch' => $branch ?? 'Lilongwe',
            'swift_code' => $swiftCode ?? 'NBMAMWMW',
        ];
    }

    /**
     * 5.4 — Get last 3 payment records for the client.
     */
    private function getRecentPayments(int $clientId): array
    {
        return ClientPayment::where('client_id', $clientId)
            ->where('paid', true)
            ->orderByDesc('updated_at')
            ->limit(3)
            ->get()
            ->map(fn($payment) => [
                'id' => $payment->id,
                'month' => $payment->month,
                'year' => $payment->year,
                'amount_paid' => round((float) ($payment->amount_paid + $payment->prepaid_amount), 2),
                'paid_at' => $payment->updated_at?->toISOString(),
                'period' => now()->month($payment->month)->format('F') . ' ' . $payment->year,
            ])
            ->toArray();
    }

    /**
     * 5.3 — Get important contacts for the client dashboard.
     */
    private function getImportantContacts(Client $client, $siteIds): array
    {
        $contacts = [];

        // 1. Hotline / Control Room (24/7 emergency)
        $hotline = ControlRoomSetting::where('key', 'emergency_hotline')->value('value');
        $hotline = is_string($hotline) ? json_decode($hotline) : $hotline;

        $contacts[] = [
            'name' => $hotline ?? '+265 999 000 000',
            'role' => '24/7 Emergency Hotline',
            'phone' => $hotline ?? '+265 999 000 000',
            'email' => null,
            'type' => 'hotline',
            'icon' => 'PhoneCall',
        ];

        // 2. Zone Commander (via client's sites → zone)
        $zoneIds = DB::table('client_sites')
            ->whereIn('id', $siteIds)
            ->whereNotNull('zone_id')
            ->distinct()
            ->pluck('zone_id');

        if ($zoneIds->isNotEmpty()) {
            $zoneCommander = User::whereHas('roles', fn($q) => $q->where('name', 'zone_commander'))
                ->whereIn('zone_id', $zoneIds)
                ->first();

            if ($zoneCommander) {
                $contacts[] = [
                    'name' => $zoneCommander->name,
                    'role' => 'Zone Commander',
                    'phone' => $zoneCommander->phone,
                    'email' => $zoneCommander->email,
                    'type' => 'personnel',
                    'icon' => 'UserCheck',
                ];
            } else {
                $contacts[] = [
                    'name' => 'Not Assigned',
                    'role' => 'Zone Commander',
                    'phone' => null,
                    'email' => null,
                    'type' => 'placeholder',
                    'icon' => 'UserCheck',
                ];
            }
        } else {
            $contacts[] = [
                'name' => 'Not Assigned',
                'role' => 'Zone Commander',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'UserCheck',
            ];
        }

        // 3. Operations Manager
        $opsManager = User::whereHas('roles', fn($q) => $q->where('name', 'operations_manager'))
            ->where('status', 'active')
            ->first();

        if ($opsManager) {
            $contacts[] = [
                'name' => $opsManager->name,
                'role' => 'Operations Manager',
                'phone' => $opsManager->phone,
                'email' => $opsManager->email,
                'type' => 'personnel',
                'icon' => 'Briefcase',
            ];
        } else {
            $contacts[] = [
                'name' => 'Not Assigned',
                'role' => 'Operations Manager',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'Briefcase',
            ];
        }

        // 4. Commercial Director
        $commercialDirector = User::whereHas('roles', fn($q) => $q->where('name', 'commercial_director'))
            ->where('status', 'active')
            ->first();

        if ($commercialDirector) {
            $contacts[] = [
                'name' => $commercialDirector->name,
                'role' => 'Commercial Director',
                'phone' => $commercialDirector->phone,
                'email' => $commercialDirector->email,
                'type' => 'personnel',
                'icon' => 'TrendingUp',
            ];
        } else {
            $contacts[] = [
                'name' => 'Not Assigned',
                'role' => 'Commercial Director',
                'phone' => null,
                'email' => null,
                'type' => 'placeholder',
                'icon' => 'TrendingUp',
            ];
        }

        return $contacts;
    }

    /**
     * 5.2 — Get the client's contract data for the dashboard.
     */
    private function getClientContractData(int $clientId): ?array
    {
        $contract = ClientContract::where('client_id', $clientId)
            ->whereIn('status', ['draft', 'sent', 'reminded', 'signed', 'hard_copy'])
            ->orderByDesc('created_at')
            ->first();

        if (!$contract) {
            return null;
        }

        // One shared shape (ClientContractResource) serves the dashboard ribbon
        // and the "My Contract" index page, so the two cannot drift apart.
        return (new ClientContractResource($contract))->resolve();
    }

    private function getContractStatus(Client $client): array
    {
        if (!$client->contract_end_date) {
            return [
                'status' => 'active',
                'message' => 'Contract active (no end date)',
                'days_remaining' => null,
                'is_expiring_soon' => false,
            ];
        }

        $daysRemaining = now()->diffInDays($client->contract_end_date, false);
        $isExpiringSoon = $daysRemaining <= 30 && $daysRemaining > 0;
        $isExpired = $daysRemaining < 0;

        if ($isExpired) {
            return [
                'status' => 'expired',
                'message' => 'Contract expired ' . abs($daysRemaining) . ' days ago',
                'days_remaining' => $daysRemaining,
                'is_expiring_soon' => false,
            ];
        }

        if ($isExpiringSoon) {
            return [
                'status' => 'expiring',
                'message' => 'Contract expires in ' . $daysRemaining . ' days',
                'days_remaining' => $daysRemaining,
                'is_expiring_soon' => true,
            ];
        }

        return [
            'status' => 'active',
            'message' => 'Contract active - ' . $daysRemaining . ' days remaining',
            'days_remaining' => $daysRemaining,
            'is_expiring_soon' => false,
        ];
    }
}
