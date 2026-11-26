<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Exceptions\PayChanguException;
use App\Models\Guards\Client;
use App\Models\Guards\Attendance;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\RelieverRotation;
use App\Models\Incident;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Models\SupportTicket;
use App\Models\SupportTicketReply;
use App\Models\ControlRoomSetting;
use App\Services\PayChanguService;
use App\Services\Client\ClientPortalContactsService;
use App\Jobs\VerifyPayChanguTransactionJob;
use App\Services\Client\ClientScopingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PortalController extends Controller
{
    /**
     * Get the client's linked client ID
     */
    private function getClientId(): ?int
    {
        return app(ClientScopingService::class)->getPrimaryClientId();
    }

    /**
     * Client contacts directory.
     */
    public function contacts(): \Inertia\Response
    {
        return $this->renderContacts();
    }

    /**
     * Individual contact details from the same client-scoped directory.
     */
    public function contact(int $contact): \Inertia\Response
    {
        return $this->renderContacts($contact);
    }

    private function renderContacts(?int $selectedContact = null): \Inertia\Response
    {
        $clientId = $this->getClientId();
        $client = $clientId ? Client::find($clientId) : null;
        $contacts = $client
            ? app(ClientPortalContactsService::class)->getContacts(
                $client->sites()->where('status', 'active')->pluck('id')
            )
            : [];

        if ($selectedContact !== null) {
            abort_unless(array_key_exists($selectedContact, $contacts), 404);
        }

        return Inertia::render('Client/Contacts', [
            'client' => $client ? ['id' => $client->id, 'name' => $client->name] : null,
            'contacts' => $contacts,
            'selectedContact' => $selectedContact === null ? null : $contacts[$selectedContact],
        ]);
    }

    /**
     * Services currently assigned to the client's account.
     */
    public function services(): \Inertia\Response
    {
        $clientId = $this->getClientId();
        $client = $clientId ? Client::find($clientId) : null;

        $services = $client
            ? $client->services()
                ->where('services.active', true)
                ->orderBy('services.name')
                ->get(['services.id', 'services.name', 'services.description'])
                ->map(fn($service) => [
                    'id' => $service->id,
                    'name' => $service->name,
                    'description' => $service->description,
                    'quantity' => $service->pivot->quantity,
                ])
                ->values()
            : [];

        return Inertia::render('Client/Services', [
            'client' => $client ? ['id' => $client->id, 'name' => $client->name] : null,
            'services' => $services,
        ]);
    }

    /**
     * Client sites page
     */
    public function sites(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return Inertia::render('Client/Sites', [
                'client' => null,
                'sites' => [],
            ]);
        }

        $client = Client::find($clientId);
        $sites = $client->sites()
            ->with(['zone:id,name'])
            ->orderBy('name')
            ->get();

        // Get guards on duty per site
        $siteIds = $sites->pluck('id');
        $guardsOnDuty = Attendance::with(['guardRelation:id,name,phone,position'])
            ->whereIn('client_site_id', $siteIds)
            ->whereDate('date', today())
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->get()
            ->groupBy('client_site_id');

        return Inertia::render('Client/Sites', [
            'client' => ['id' => $client->id, 'name' => $client->name],
            'sites' => $sites->map(fn($site) => [
                'id' => $site->id,
                'name' => $site->name,
                'address' => $site->address,
                'contact_person' => $site->contact_person,
                'phone' => $site->phone,
                'required_guards' => $site->required_guards,
                'status' => $site->status,
                'site_type' => $site->site_type,
                'zone_name' => $site->zone?->name,
                // The ClientSite model casts these to decimal:8, which Eloquent
                // returns as strings. Emit real floats so the portal contract
                // matches its TypeScript types (and numeric formatting works).
                'latitude' => $site->latitude !== null ? (float) $site->latitude : null,
                'longitude' => $site->longitude !== null ? (float) $site->longitude : null,
                'checkpoints_count' => $site->checkpoints()->count(),
                'active_guards' => $guardsOnDuty->get($site->id)?->count() ?? 0,
                'guards_on_duty' => $guardsOnDuty->get($site->id)?->map(fn($att) => [
                    'id' => $att->id,
                    'guard_id' => $att->guard_id,
                    'guard_name' => $att->guardRelation?->name,
                    'position' => $att->guardRelation?->position,
                    'check_in_time' => $att->check_in_time?->format('H:i'),
                    'status' => $att->status,
                ])->values() ?? [],
            ]),
        ]);
    }

    /**
     * Client reports/incidents page
     */
    public function reports(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return Inertia::render('Client/Reports', [
                'client' => null,
                'incidents' => [],
                'submittedReports' => [],
            ]);
        }

        $client = Client::find($clientId);
        $siteIds = $client->sites()->pluck('id');

        $incidents = Incident::with(['clientSite:id,name', 'guardRelation:id,name'])
            ->whereIn('client_site_id', $siteIds)
            ->orderBy('created_at', 'desc')
            ->get([
                'id', 'title', 'description', 'type', 'severity', 'status',
                'client_site_id', 'guard_id', 'created_at', 'resolved_at'
            ]);

        $submittedReports = SupportTicket::query()
            ->where('client_id', $client->id)
            ->where('category', 'security')
            ->with(['replies' => fn ($query) => $query
                ->where('is_internal', false)
                ->orderBy('created_at')])
            ->latest()
            ->get()
            ->map(fn ($ticket) => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'subject' => $ticket->subject,
                'status' => $ticket->status,
                'created_at' => $ticket->created_at->toISOString(),
                'message' => $ticket->replies->first()?->message,
            ]);

        return Inertia::render('Client/Reports', [
            'client' => ['id' => $client->id, 'name' => $client->name],
            'incidents' => $incidents->map(fn($incident) => [
                'id' => $incident->id,
                'title' => $incident->title,
                'description' => $incident->description,
                'type' => $incident->type,
                'severity' => $incident->severity,
                'status' => $incident->status,
                'site_name' => $incident->clientSite?->name,
                'guard_name' => $incident->guardRelation?->name,
                'created_at' => $incident->created_at,
                'resolved_at' => $incident->resolved_at,
            ]),
            'submittedReports' => $submittedReports,
        ]);
    }

    /**
     * Client invoices page
     */
    public function invoices(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return Inertia::render('Client/Invoices', [
                'client' => null,
                'invoices' => [],
                'paymentSummary' => null,
            ]);
        }

        $client = Client::find($clientId);

        $invoices = Invoice::where('client_id', $client->id)
            ->orderBy('created_at', 'desc')
            ->with(['payments.recordedBy:id,name'])
            ->get([
                'id', 'invoice_number', 'total_amount', 'status',
                'due_date', 'billing_month', 'billing_year', 'created_at'
            ]);

        $paymentSummary = $client->getPaymentSummary(now()->year);

        $paychanguService = app(PayChanguService::class);

        return Inertia::render('Client/Invoices', [
            'client' => [
                'id' => $client->id,
                'name' => $client->name,
                'monthly_rate' => $client->monthly_rate,
            ],
            'bankDetails' => $this->getBankDetails(),
            'paychangu' => [
                'enabled'      => $paychanguService->isConfigured(),
                'public_key'   => $paychanguService->getPublicKey(),
                'callback_url' => route('client.invoices.payment-callback'),
                'return_url'   => route('client.invoices'),
            ],
            'invoices' => $invoices->map(fn($invoice) => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'total_amount' => $invoice->total_amount,
                'status' => $invoice->status,
                'due_date' => $invoice->due_date,
                'billing_month' => $invoice->billing_month,
                'billing_year' => $invoice->billing_year,
                'billing_period' => $invoice->billing_month && $invoice->billing_year
                    ? "{$invoice->billing_month}/{$invoice->billing_year}"
                    : null,
                'created_at' => $invoice->created_at,
                'paid_date' => $invoice->paid_date,
                'payments' => $invoice->payments->map(fn($p) => [
                    'id' => $p->id,
                    'amount' => $p->amount,
                    'payment_date' => $p->payment_date,
                    'payment_method' => $p->payment_method,
                    'reference' => $p->reference,
                    'notes' => $p->notes,
                    'recorded_by' => $p->recordedBy ? [
                        'id' => $p->recordedBy->id,
                        'name' => $p->recordedBy->name,
                    ] : null,
                ])->values(),
              ]),
            'paymentSummary' => $paymentSummary ? [
                'expected_amount' => $paymentSummary['expected_amount'] ?? 0,
                'total_due' => $paymentSummary['total_due'] ?? 0,
                'total_paid' => $paymentSummary['total_paid'] ?? 0,
                'outstanding_amount' => $paymentSummary['outstanding_amount'] ?? 0,
                'outstanding_months' => $paymentSummary['outstanding_months'] ?? 0,
                'is_overdue' => $paymentSummary['is_overdue'] ?? false,
            ] : null,
        ]);
    }

    /**
     * Return PayChangu Inline Checkout parameters as JSON.
     *
     * The frontend calls this endpoint before opening the PayChangu popup.
     * Returns all fields needed by PaychanguCheckout() JS function.
     */
    public function getCheckoutParams(Request $request, PayChanguService $paychangu): \Illuminate\Http\JsonResponse
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return response()->json([
                'success' => false,
                'message' => 'Your account is not linked to any client.',
            ], 403);
        }

        $validated = $request->validate([
            'invoice_id' => 'required|integer|exists:invoices,id',
        ]);

        $invoice = Invoice::where('client_id', $clientId)
            ->where('id', $validated['invoice_id'])
            ->firstOrFail();

        // Only allow payment for unpaid invoices
        if (in_array($invoice->status, ['paid', 'cancelled'])) {
            return response()->json([
                'success' => false,
                'message' => 'This invoice is already ' . $invoice->status . '.',
            ], 422);
        }

        if (! $paychangu->isConfigured()) {
            return response()->json([
                'success' => false,
                'message' => 'Payment gateway is not configured. Please contact support.',
            ], 503);
        }

        $params = $paychangu->buildInlineCheckoutParams($invoice, $user->email);
        $txRef = $params['tx_ref'];

        InvoicePayment::create([
            'invoice_id' => $invoice->id,
            'amount' => 0,
            'payment_date' => now(),
            'payment_method' => 'paychangu',
            'reference' => $txRef,
            'notes' => 'PayChangu checkout initiated; awaiting verification.',
            'recorded_by' => $user->id,
            'gateway_name' => 'paychangu',
            'gateway_transaction_id' => $txRef,
            'gateway_status' => 'pending',
            'gateway_reference' => $txRef,
        ]);

        return response()->json([
            'success' => true,
            'params'  => $params,
        ]);
    }

    /**
     * Handle the callback redirect from PayChangu after inline checkout.
     *
     * PayChangu redirects here with tx_ref and status query params.
     * We verify the transaction server-side before confirming payment.
     */
    public function paymentCallback(Request $request, PayChanguService $paychangu): \Illuminate\Http\RedirectResponse
    {
        $txRef = $request->query('tx_ref');
        $status = $request->query('status');

        if (empty($txRef)) {
            return redirect()->route('client.invoices')
                ->with('error', 'Invalid payment callback. No transaction reference provided.');
        }

        try {
            $verification = $paychangu->verifyTransaction($txRef);
        } catch (PayChanguException $e) {
            Log::error('PayChangu callback verification failed', [
                'tx_ref' => $txRef,
                'error'  => $e->getMessage(),
            ]);

            // Dispatch background job to retry verification later
            $invoiceId = $this->extractInvoiceIdFromTxRef($txRef);
            if ($invoiceId) {
                VerifyPayChanguTransactionJob::dispatch($txRef, $invoiceId);
            }

            return redirect()->route('client.invoices')
                ->with('warning', 'Payment could not be verified immediately. We will check again shortly. If you were charged, please contact support.');
        }

        $data = $verification['data'] ?? [];
        $gatewayStatus = strtolower($data['status'] ?? $status ?? '');

        if ($gatewayStatus !== 'success') {
            return redirect()->route('client.invoices')
                ->with('error', 'Payment was not successful. Please try again or use a different payment method.');
        }

        // Find the invoice by tx_ref pattern or existing payment record
        $invoice = $this->findInvoiceByTxRef($txRef);

        if (! $invoice) {
            Log::error('PayChangu callback: invoice not found for tx_ref', ['tx_ref' => $txRef]);
            return redirect()->route('client.invoices')
                ->with('error', 'Payment received but could not be matched to an invoice. Please contact support.');
        }

        // Validate amount and currency
        $expectedAmount = (float) $invoice->total_amount;
        $expectedCurrency = config('services.paychangu.currency', 'MWK');
        $validation = $paychangu->validateVerificationResponse($verification, $expectedAmount, $expectedCurrency);

        if (! $validation['valid']) {
            Log::warning('PayChangu callback validation failed', [
                'tx_ref'  => $txRef,
                'errors'  => $validation['errors'],
            ]);

            return redirect()->route('client.invoices')
                ->with('error', 'Payment verification failed: ' . implode(' ', $validation['errors']));
        }

        // Create or update InvoicePayment record
        $gatewayTransactionId = $data['reference'] ?? $txRef;
        $payment = InvoicePayment::where('invoice_id', $invoice->id)
            ->where('gateway_name', 'paychangu')
            ->where(function ($query) use ($txRef): void {
                $query->where('gateway_reference', $txRef)
                    ->orWhere('gateway_transaction_id', $txRef);
            })
            ->first();

        if (! $payment) {
            $payment = new InvoicePayment([
                'invoice_id' => $invoice->id,
                'gateway_name' => 'paychangu',
                'recorded_by' => $invoice->user_id,
            ]);
        }

        $payment->fill([
            'amount' => (float) ($data['amount'] ?? $invoice->total_amount),
            'payment_date' => now(),
            'payment_method' => 'paychangu',
            'gateway_transaction_id' => (string) $gatewayTransactionId,
            'reference' => $txRef,
            'notes' => 'PayChangu inline checkout — ' . ($data['authorization']['channel'] ?? 'online'),
            'gateway_status' => 'success',
            'gateway_reference' => $txRef,
            'gateway_payload' => json_encode($verification),
            'gateway_paid_at' => now(),
            'recorded_by' => $invoice->user_id,
        ]);
        $payment->save();

        // Mark invoice as paid if not already. markAsPaid() dispatches
        // InvoicePaymentChanged, which syncs the client payment ledger.
        if ($invoice->status !== 'paid') {
            $invoice->markAsPaid();
        }

        return redirect()->route('client.invoices')
            ->with('success', "Payment successful! Invoice {$invoice->invoice_number} has been marked as paid.");
    }

    /**
     * Record a "Pay Now" intent (bank transfer) from the client portal.
     *
     * Creates a billing support ticket so the finance team can reconcile
     * the payment once the client completes the bank transfer.
     */
    public function manualPaymentIntent(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return redirect()->back()->with('error', 'Your account is not linked to any client.');
        }

        $validated = $request->validate([
            'invoice_id' => 'nullable|integer|exists:invoices,id',
            'amount' => 'required|numeric|min:0',
            'reference' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:2000',
            'proof_of_payment' => 'nullable|file|max:10240|mimes:pdf,jpg,jpeg,png,webp',
        ]);

        $client = Client::find($clientId);

        $invoice = null;
        if (!empty($validated['invoice_id'])) {
            $invoice = Invoice::where('client_id', $client->id)
                ->where('id', $validated['invoice_id'])
                ->first();
        }

        $invoiceLabel = $invoice
            ? "invoice {$invoice->invoice_number}"
            : 'current outstanding balance';

        $subject = "Payment intent — {$client->name} ({$invoiceLabel})";
        $ticketNumber = 'TKT-' . strtoupper(uniqid());

        $message = "A client has indicated they intend to pay {$this->formatCurrency($validated['amount'])} "
            . "against {$invoiceLabel}.\n\n"
            . "Client: {$client->name}\n"
            . "Contact: " . ($client->contact_person ?: $user->name) . ($client->phone ? " ({$client->phone})" : '') . "\n"
            . ($invoice ? "Invoice: {$invoice->invoice_number}\n" : '')
            . "Amount: " . $this->formatCurrency($validated['amount']) . "\n"
            . ($validated['reference'] ? "Payment reference: {$validated['reference']}\n" : '')
            . ($validated['notes'] ? "Notes: {$validated['notes']}\n" : '')
            . "\nPlease reconcile this payment and update the client's billing records.";

        $proof = $request->file('proof_of_payment');
        $proofPath = $proof?->store('payment-proofs', 'local');
        if ($proof && ! $proofPath) {
            throw new \RuntimeException('Unable to store proof of payment.');
        }

        try {
            $ticket = DB::transaction(function () use ($ticketNumber, $user, $client, $subject, $message, $proof, $proofPath) {
                $ticket = SupportTicket::create([
                    'ticket_number' => $ticketNumber,
                    'user_id' => $user->id,
                    'client_id' => $client->id,
                    'subject' => $subject,
                    'category' => 'billing',
                    'priority' => 'medium',
                    'status' => 'open',
                ]);

                SupportTicketReply::create([
                    'ticket_id' => $ticket->id,
                    'user_id' => $user->id,
                    'message' => $message,
                    'is_internal' => false,
                    'payment_proof_path' => $proofPath,
                    'payment_proof_name' => $proof ? mb_substr($proof->getClientOriginalName(), 0, 255) : null,
                    'payment_proof_mime_type' => $proof?->getMimeType(),
                    'payment_proof_size' => $proof?->getSize(),
                ]);

                return $ticket;
            });
        } catch (\Throwable $exception) {
            if ($proofPath && ! Storage::disk('local')->delete($proofPath)) {
                Log::warning('Failed to remove payment proof after payment-intent creation failed.', [
                    'path' => $proofPath,
                    'exception' => $exception->getMessage(),
                ]);
            }

            throw $exception;
        }

        return redirect()->route('client.support.show', $ticket->id)
            ->with('success', 'Payment intent recorded. Track it in your support ticket.');
    }

    /**
     * Fetch company bank details from ControlRoomSetting.
     */
    private function getBankDetails(): ?array
    {
        $bankName = ControlRoomSetting::where('key', 'company_bank_name')->value('value');
        $accountNumber = ControlRoomSetting::where('key', 'company_bank_account_number')->value('value');
        $branch = ControlRoomSetting::where('key', 'company_bank_branch')->value('value');
        $swiftCode = ControlRoomSetting::where('key', 'company_bank_swift')->value('value');

        $decode = function ($value) {
            return is_string($value) ? json_decode($value) : $value;
        };

        $bankName = $decode($bankName);
        $accountNumber = $decode($accountNumber);
        $branch = $decode($branch);
        $swiftCode = $decode($swiftCode);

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
     * Format a number as MWK currency for ticket messages.
     */
    private function formatCurrency(float $amount): string
    {
        return 'MWK ' . number_format($amount, 2);
    }

    /**
     * Client guards page.
     *
     * Shows the security personnel protecting the client's sites:
     * guards assigned to each site, the relievers covering each site,
     * and the standby pool. Guard shift schedules are intentionally not
     * exposed to clients — only who is assigned, never when they work.
     */
    public function guards(): \Inertia\Response
    {
        $clientId = $this->getClientId();

        if (!$clientId) {
            return Inertia::render('Client/Guards', [
                'client' => null,
                'sites' => [],
                'standbyGuards' => [],
                'totals' => $this->emptyGuardTotals(),
            ]);
        }

        $client = Client::find($clientId);
        $sites = $client->sites()
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'address', 'status', 'required_guards']);

        $siteIds = $sites->pluck('id');

        // Guards currently assigned to each site: an active assignment whose
        // date range covers today.
        $assignmentsBySite = GuardAssignment::with('assignedGuard:id,name,employee_id,phone,position,guard_type')
            ->whereIn('client_site_id', $siteIds)
            ->whereHas('assignedGuard', fn ($query) => $query->where('status', 'active'))
            ->where('is_active', true)
            ->where('start_date', '<=', today())
            ->where(function ($q) {
                $q->whereNull('end_date')->orWhere('end_date', '>=', today());
            })
            ->orderBy('start_date')
            ->get()
            ->groupBy('client_site_id');

        // Relievers that have covered each site. Rotations are only used to
        // discover which relievers support which site — no shift detail is
        // surfaced to the client.
        $relieversBySite = RelieverRotation::with('guardRelation:id,name,employee_id,phone,position,guard_type')
            ->whereIn('client_site_id', $siteIds)
            ->whereHas('guardRelation', fn ($query) => $query->where('status', 'active'))
            ->get()
            ->groupBy('client_site_id');

        $standbyGuards = Guard::query()
            ->where('guard_type', 'standby')
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id', 'phone', 'position', 'guard_type']);

        $sitesPayload = $sites->map(function ($site) use ($assignmentsBySite, $relieversBySite) {
            return [
                'id' => $site->id,
                'name' => $site->name,
                'address' => $site->address,
                'status' => $site->status,
                'required_guards' => (int) $site->required_guards,
                'assigned_guards' => $this->mapAssignedGuards($assignmentsBySite->get($site->id, collect())),
                'relievers' => $this->mapRelievers($relieversBySite->get($site->id, collect())),
            ];
        });

        return Inertia::render('Client/Guards', [
            'client' => ['id' => $client->id, 'name' => $client->name],
            'sites' => $sitesPayload,
            'standbyGuards' => $standbyGuards->map(fn($guard) => [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'phone' => $guard->phone,
                'position' => $guard->position,
                'guard_type' => $guard->guard_type ?? 'standby',
            ])->values(),
            'totals' => [
                'sites' => $sites->count(),
                'assigned' => $sitesPayload->sum(fn($site) => $site['assigned_guards']->count()),
                'relievers' => $sitesPayload->sum(fn($site) => $site['relievers']->count()),
                'standby' => $standbyGuards->count(),
            ],
        ]);
    }

    /**
     * Client profile page
     */
    public function profile(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        $client = $clientId ? Client::with(['supervisor:id,name,email,phone'])->find($clientId) : null;

        return Inertia::render('Client/Profile', [
            'client' => $client ? [
                'id' => $client->id,
                'name' => $client->name,
                'contact_person' => $client->contact_person,
                'email' => $client->email,
                'phone' => $client->phone,
                'address' => $client->address,
                'contract_start_date' => $client->contract_start_date?->toDateString(),
                'contract_end_date' => $client->contract_end_date?->toDateString(),
                'monthly_rate' => $client->getMonthlyDueAmount(),
                'status' => $client->status,
                'supervisor' => $client->supervisor ? [
                    'name' => $client->supervisor->name,
                    'email' => $client->supervisor->email,
                    'phone' => $client->supervisor->phone,
                ] : null,
            ] : null,
        ]);
    }

    /**
     * Update client user profile
     */
    public function updateProfile(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = auth()->user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:20',
        ]);

        $user->update($validated);

        return redirect()->back()->with('success', 'Profile updated successfully.');
    }

    /**
     * Update client user password
     */
    public function updatePassword(Request $request): \Illuminate\Http\RedirectResponse
    {
        $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $user = auth()->user();

        if (!Hash::check($request->current_password, $user->password)) {
            return redirect()->back()->withErrors(['current_password' => 'The current password is incorrect.']);
        }

        $user->update([
            'password' => Hash::make($request->password),
        ]);

        return redirect()->back()->with('success', 'Password updated successfully.');
    }

    /**
     * Client support tickets page
     */
    public function support(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        if (!$clientId) {
            return Inertia::render('Client/Support', [
                'client' => null,
                'tickets' => [],
            ]);
        }

        $client = Client::find($clientId);

        // Get tickets for this client (from client_user relationship)
        $tickets = SupportTicket::where('user_id', $user->id)
            ->orWhere('client_id', $clientId)
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Client/Support', [
            'client' => ['id' => $client->id, 'name' => $client->name],
            'tickets' => $tickets->map(fn($ticket) => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'subject' => $ticket->subject,
                'category' => $ticket->category,
                'priority' => $ticket->priority,
                'status' => $ticket->status,
                'created_at' => $ticket->created_at->toISOString(),
                'updated_at' => $ticket->updated_at->toISOString(),
            ]),
        ]);
    }

    /**
     * Store a new support ticket
     */
    public function storeTicket(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        $validated = $request->validate([
            'subject' => 'required|string|max:255',
            'category' => 'required|string|in:technical,billing,security,general',
            'priority' => 'required|string|in:low,medium,high,urgent',
            'message' => 'required|string|max:5000',
        ]);

        $ticketNumber = 'TKT-' . strtoupper(uniqid());

        $ticket = SupportTicket::create([
            'ticket_number' => $ticketNumber,
            'user_id' => $user->id,
            'client_id' => $clientId,
            'subject' => $validated['subject'],
            'category' => $validated['category'],
            'priority' => $validated['priority'],
            'status' => 'open',
        ]);

        // Create the initial reply/message
        SupportTicketReply::create([
            'ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => $validated['message'],
            'is_internal' => false,
        ]);

        return redirect()->route('client.support.show', $ticket->id)->with('success', 'Support ticket created successfully.');
    }

    /**
     * Show a specific support ticket
     */
    public function showTicket(int $ticketId): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        $ticket = SupportTicket::with([
            'replies' => fn ($query) => $query
                ->where('is_internal', false)
                ->with('user:id,name'),
        ])
            ->where('id', $ticketId)
            ->where(function ($query) use ($user, $clientId) {
                $query->where('user_id', $user->id)
                    ->orWhere('client_id', $clientId);
            })
            ->firstOrFail();

        return Inertia::render('Client/SupportDetail', [
            'ticket' => [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'subject' => $ticket->subject,
                'category' => $ticket->category,
                'priority' => $ticket->priority,
                'status' => $ticket->status,
                'created_at' => $ticket->created_at->toISOString(),
                'updated_at' => $ticket->updated_at->toISOString(),
                'replies' => $ticket->replies->map(fn($reply) => [
                    'id' => $reply->id,
                    'user_name' => $reply->user?->name,
                    'message' => $reply->message,
                    'created_at' => $reply->created_at->toISOString(),
                    'payment_proof' => $reply->payment_proof_path ? [
                        'name' => $reply->payment_proof_name,
                        'url' => route('client.support.attachments.download', [$ticket->id, $reply->id]),
                    ] : null,
                ]),
            ],
        ]);
    }

    /**
     * Download a proof of payment attached to a ticket visible to this client.
     */
    public function downloadPaymentProof(int $ticketId, int $replyId): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $user = auth()->user();
        $clientId = $this->getClientId();
        $ticket = SupportTicket::query()
            ->whereKey($ticketId)
            ->where(function ($query) use ($user, $clientId) {
                $query->where('user_id', $user->id)
                    ->orWhere('client_id', $clientId);
            })
            ->firstOrFail();
        $reply = $ticket->replies()
            ->whereKey($replyId)
            ->where('is_internal', false)
            ->whereNotNull('payment_proof_path')
            ->firstOrFail();

        abort_unless(Storage::disk('local')->exists($reply->payment_proof_path), 404);

        return Storage::disk('local')->download($reply->payment_proof_path, $reply->payment_proof_name);
    }

    /**
     * Reply to a support ticket
     */
    public function replyTicket(Request $request, int $ticketId): \Illuminate\Http\RedirectResponse
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        $ticket = SupportTicket::where('id', $ticketId)
            ->where(function ($query) use ($user, $clientId) {
                $query->where('user_id', $user->id)
                    ->orWhere('client_id', $clientId);
            })
            ->firstOrFail();

        $validated = $request->validate([
            'message' => 'required|string|max:5000',
        ]);

        SupportTicketReply::create([
            'ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => $validated['message'],
            'is_internal' => false,
        ]);

        // Update ticket status if it was closed
        if ($ticket->status === 'closed') {
            $ticket->update(['status' => 'open']);
        }

        return redirect()->back()->with('success', 'Reply added successfully.');
    }

    /**
     * Client settings page
     */
    public function settings(): \Inertia\Response
    {
        $user = auth()->user();
        $clientId = $this->getClientId();

        $client = $clientId ? Client::find($clientId) : null;

        // Get user's notification preferences (stored in settings JSON column or separate table)
        $settings = $user->settings ?? [];

        return Inertia::render('Client/Settings', [
            'client' => $client ? [
                'id' => $client->id,
                'name' => $client->name,
            ] : null,
            'settings' => [
                'email_notifications' => $settings['email_notifications'] ?? true,
                'sms_notifications' => $settings['sms_notifications'] ?? false,
                'push_notifications' => $settings['push_notifications'] ?? true,
                'incident_alerts' => $settings['incident_alerts'] ?? true,
                'invoice_reminders' => $settings['invoice_reminders'] ?? true,
                'report_notifications' => $settings['report_notifications'] ?? true,
                'language' => $settings['language'] ?? 'en',
                'timezone' => $settings['timezone'] ?? 'Africa/Blantyre',
                'date_format' => $settings['date_format'] ?? 'd/m/Y',
            ],
        ]);
    }

    /**
     * Update client user settings
     */
    public function updateSettings(Request $request): \Illuminate\Http\RedirectResponse
    {
        $user = auth()->user();

        $validated = $request->validate([
            'email_notifications' => 'boolean',
            'sms_notifications' => 'boolean',
            'push_notifications' => 'boolean',
            'incident_alerts' => 'boolean',
            'invoice_reminders' => 'boolean',
            'report_notifications' => 'boolean',
            'language' => 'string|in:en',
            'timezone' => 'string|timezone',
            'date_format' => 'string|in:d/m/Y,m/d/Y,Y-m-d',
        ]);

        // Store settings in user's settings JSON column
        $user->settings = array_merge($user->settings ?? [], $validated);
        $user->save();

        return redirect()->back()->with('success', 'Settings updated successfully.');
    }

    // ─── Private Helpers ────────────────────────────────────────────────

    /**
     * Zeroed guard totals for a client with no linked account.
     */
    private function emptyGuardTotals(): array
    {
        return ['sites' => 0, 'assigned' => 0, 'relievers' => 0, 'standby' => 0];
    }

    /**
     * Map active guard assignments into the portal's guard shape.
     *
     * @param  \Illuminate\Support\Collection  $assignments
     */
    private function mapAssignedGuards($assignments)
    {
        return $assignments
            ->map(function ($assignment) {
                $guard = $assignment->assignedGuard;

                if (!$guard) {
                    return null;
                }

                return [
                    'id' => $guard->id,
                    'name' => $guard->name,
                    'employee_id' => $guard->employee_id,
                    'phone' => $guard->phone,
                    'position' => $guard->position,
                    'guard_type' => $guard->guard_type ?? 'permanent',
                    'assignment_type' => $assignment->assignment_type,
                    'assigned_since' => $assignment->start_date?->toDateString(),
                ];
            })
            ->filter()
            ->unique('id')
            ->values();
    }

    /**
     * Map reliever rotations into distinct reliever records for a single site.
     *
     * @param  \Illuminate\Support\Collection  $rotations
     */
    private function mapRelievers($rotations)
    {
        return $rotations
            ->map(fn($rotation) => $rotation->guardRelation)
            ->filter()
            ->unique('id')
            ->map(fn($guard) => [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'phone' => $guard->phone,
                'position' => $guard->position,
                'guard_type' => $guard->guard_type ?? 'reliever',
            ])
            ->values();
    }

    /**
     * Find an invoice by the PayChangu tx_ref.
     *
     * Looks up by existing InvoicePayment gateway_reference, then
     * falls back to parsing the tx_ref pattern "INV-{invoice_number}-{random}".
     */
    private function findInvoiceByTxRef(string $txRef): ?Invoice
    {
        $payment = InvoicePayment::where('gateway_name', 'paychangu')
            ->where('gateway_reference', $txRef)
            ->first();

        if ($payment) {
            return Invoice::find($payment->invoice_id);
        }

        return $this->extractInvoiceFromTxRef($txRef);
    }

    /**
     * Extract the invoice ID from a tx_ref of format "INV-{number}-{random}".
     */
    private function extractInvoiceIdFromTxRef(string $txRef): ?int
    {
        $invoice = $this->extractInvoiceFromTxRef($txRef);

        return $invoice?->id;
    }

    /**
     * Parse a tx_ref and find the invoice.
     *
     * The invoice number is extracted via PayChanguService::extractInvoiceNumberFromTxRef(),
     * which handles both the current "INV-{number}-{random}" format and the legacy
     * double-prefix "INV-INV-{number}-{random}" format.
     */
    private function extractInvoiceFromTxRef(string $txRef): ?Invoice
    {
        $invoiceNumber = PayChanguService::extractInvoiceNumberFromTxRef($txRef);

        if (! $invoiceNumber) {
            return null;
        }

        return Invoice::where('invoice_number', $invoiceNumber)->first();
    }
}
