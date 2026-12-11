<?php

namespace App\Http\Controllers\Finance;

use App\Models\Invoice;
use App\Models\InvoiceAuditLog;
use App\Models\Setting;
use App\Models\Guards\Client as GuardClient;
use App\Models\Service;
use App\Http\Controllers\Controller;
use App\Services\Finance\MalawiInvoiceTaxCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\Response as HttpResponse;
use App\Mail\InvoiceMailable;
use App\Mail\InvoicePaymentReceived;
use Barryvdh\DomPDF\Facade\Pdf;

class InvoiceController extends Controller
{
    /**
     * Log invoice action to audit log
     */
    private function logInvoiceAction(
        Invoice $invoice,
        string $action,
        ?string $field = null,
        ?string $oldValue = null,
        ?string $newValue = null,
        ?string $notes = null
    ): void {
        InvoiceAuditLog::log(
            $invoice->id,
            Auth::id(),
            $action,
            $field,
            $oldValue,
            $newValue,
            $notes
        );
    }

    /**
     * Display a listing of invoices
     */
    public function index(Request $request): InertiaResponse
    {
        $query = Invoice::with('user')
            ->orderBy('invoice_date', 'desc');

        // Filter by status
        if ($request->filled('status')) {
            $query->byStatus($request->status);
        }

        // Filter by date range
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->byDateRange($request->start_date, $request->end_date);
        }

        $invoices = $query->paginate(15)->withQueryString();

        // Calculate summary
        $summary = [
            'total' => Invoice::sum('total_amount'),
            'paid' => Invoice::paid()->sum('total_amount'),
            'unpaid' => Invoice::unpaid()->sum('total_amount'),
            'overdue' => Invoice::overdue()->count(),
        ];

        $clients = GuardClient::select('id', 'name', 'contact_person', 'phone', 'email', 'monthly_rate')
            ->orderBy('name')
            ->get();
        $invoiceDefaults = $this->invoiceDefaults();

        return Inertia::render('Finance/Invoices/Index', [
            'invoices' => $invoices,
            'summary' => $summary,
            'filters' => [
                'status' => $request->status,
                'start_date' => $request->start_date,
                'end_date' => $request->end_date,
            ],
            'clients' => $clients,
            'defaultBilling' => [
                'year' => now()->year,
                'month' => now()->month,
            ],
            'invoiceDefaults' => $invoiceDefaults,
        ]);
    }

    /**
     * Store a newly created invoice
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'invoice_number' => 'nullable|string|unique:invoices,invoice_number',
            'client_id' => 'nullable|exists:clients,id',
            'client_name' => 'required|string|max:255',
            'client_email' => 'nullable|email',
            'billing_year' => 'nullable|integer|min:2000|max:2100',
            'billing_month' => 'nullable|integer|min:1|max:12',
            'discount_amount' => 'required|numeric|min:0',
            'invoice_date' => 'required|date',
            'due_date' => 'required|date|after_or_equal:invoice_date',
            'description' => 'nullable|string',
            'notes' => 'nullable|string',
            'line_items' => ['required', 'array', 'min:1'],
            'line_items.*.description' => ['required', 'string', 'max:255'],
            'line_items.*.quantity' => ['required', 'integer', 'min:1'],
            'line_items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'line_items.*.tax_category' => ['nullable', 'in:standard,zero_rated,exempt'],
            'line_items.*.price_includes_vat' => ['nullable', 'boolean'],
        ]);
        $calculated = $this->calculateInvoiceAmounts($validated);

        $issueDate = Carbon::parse($validated['invoice_date']);
        $billingYear = $validated['billing_year'] ?? $issueDate->year;
        $billingMonth = $validated['billing_month'] ?? $issueDate->month;

        $invoice = DB::transaction(function () use ($validated, $calculated, $billingYear, $billingMonth) {
            $invoiceNumber = $validated['invoice_number'] ?? $this->generateInvoiceNumber();
            $invoiceData = $validated;
            unset($invoiceData['line_items']);
            $amounts = $calculated;
            unset($amounts['line_items']);

            $invoice = Invoice::create(array_merge($invoiceData, $amounts, [
                'invoice_number' => $invoiceNumber,
                'user_id' => Auth::id(),
                'status' => 'draft',
                'billing_year' => $billingYear,
                'billing_month' => $billingMonth,
            ]));

            foreach ($calculated['line_items'] as $item) {
                $item['description'] = strip_tags((string) $item['description']);
                $invoice->lineItems()->create($item);
            }

            return $invoice;
        });

        $this->logInvoiceAction($invoice, 'created', null, null, null, 'Invoice created with total: ' . $invoice->total_amount);

        return redirect()->route('finance.invoices.show', $invoice)
            ->withSuccess('Invoice created successfully.');
    }

    /**
     * Display a specific invoice
     */
    public function show(Request $request, Invoice $invoice): JsonResponse|RedirectResponse
    {
        $invoice->load('user', 'lineItems', 'client', 'payments.recordedBy');

        $data = $invoice->toArray();
        if (isset($data['line_items'])) {
            $data['lineItems'] = $data['line_items'];
            unset($data['line_items']);
        }

        // Calculate payment totals
        $totalPaid = $invoice->payments->sum('amount');
        $balanceDue = max(0, $invoice->total_amount - $totalPaid);
        $data['paymentSummary'] = [
            'total_paid' => $totalPaid,
            'balance_due' => $balanceDue,
            'payment_count' => $invoice->payments->count(),
        ];

        if (! $request->header('X-Inertia') && ($request->wantsJson() || $request->ajax())) {
            return response()->json($data);
        }

        return redirect()->route('finance.invoices.index', ['view' => $invoice->id]);
    }

    public function print(Request $request, Invoice $invoice): InertiaResponse
    {
        $invoice->load('user', 'lineItems', 'client');

        $data = $invoice->toArray();
        if (isset($data['line_items'])) {
            $data['lineItems'] = $data['line_items'];
            unset($data['line_items']);
        }

        return Inertia::render('Finance/Invoices/Print', [
            'invoice' => $data,
        ]);
    }

    public function pdf(Request $request, Invoice $invoice): HttpResponse
    {
        $invoice->load('user', 'lineItems', 'client');
        $file = sprintf('Invoice-%s.pdf', $invoice->invoice_number ?: $invoice->id);
        $pdf = Pdf::loadView('pdf.invoice', [
            'invoice' => $invoice,
            'appName' => config('app.name'),
        ])->setPaper('a4', 'portrait');

        return $pdf->download($file);
    }

    /**
     * Show the form for editing an invoice
     */
    public function edit(Invoice $invoice): InertiaResponse
    {
        $this->authorize('update', $invoice);

        $invoice->load('lineItems', 'client');

        $data = $invoice->toArray();
        if (isset($data['line_items'])) {
            $data['lineItems'] = $data['line_items'];
            unset($data['line_items']);
        }

        $clients = GuardClient::select('id', 'name', 'contact_person', 'phone', 'email', 'monthly_rate')
            ->orderBy('name')
            ->get();

        return Inertia::render('Finance/Invoices/Edit', [
            'invoice' => $data,
            'clients' => $clients,
            'invoiceDefaults' => $this->invoiceDefaults(),
        ]);
    }

    /**
     * Update an invoice
     */
    public function update(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $validated = $request->validate([
            'client_id' => 'nullable|exists:clients,id',
            'client_name' => 'required|string|max:255',
            'client_email' => 'nullable|email',
            'billing_year' => 'nullable|integer|min:2000|max:2100',
            'billing_month' => 'nullable|integer|min:1|max:12',
            'discount_amount' => 'required|numeric|min:0',
            'invoice_date' => 'required|date',
            'due_date' => 'required|date|after_or_equal:invoice_date',
            'description' => 'nullable|string',
            'notes' => 'nullable|string',
            'line_items' => ['required', 'array', 'min:1'],
            'line_items.*.description' => ['required', 'string', 'max:255'],
            'line_items.*.quantity' => ['required', 'integer', 'min:1'],
            'line_items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'line_items.*.tax_category' => ['nullable', 'in:standard,zero_rated,exempt'],
            'line_items.*.price_includes_vat' => ['nullable', 'boolean'],
        ]);
        $calculated = $this->calculateInvoiceAmounts($validated);

        $issueDate = Carbon::parse($validated['invoice_date']);
        $billingYear = $validated['billing_year'] ?? $invoice->billing_year ?? $issueDate->year;
        $billingMonth = $validated['billing_month'] ?? $invoice->billing_month ?? $issueDate->month;

        DB::transaction(function () use ($invoice, $validated, $calculated, $billingYear, $billingMonth): void {
            $invoiceData = $validated;
            unset($invoiceData['line_items']);
            $amounts = $calculated;
            unset($amounts['line_items']);
            $invoice->update(array_merge($invoiceData, $amounts, [
                'invoice_date' => $validated['invoice_date'],
                'due_date' => $validated['due_date'],
                'billing_year' => $billingYear,
                'billing_month' => $billingMonth,
            ]));

            $invoice->lineItems()->delete();
            foreach ($calculated['line_items'] as $item) {
                $item['description'] = strip_tags((string) $item['description']);
                $invoice->lineItems()->create($item);
            }
        });

        $this->logInvoiceAction($invoice, 'updated');

        return redirect()->route('finance.invoices.show', $invoice)
            ->withSuccess('Invoice updated successfully.');
    }

    /**
     * Delete an invoice
     */
    public function destroy(Invoice $invoice): RedirectResponse
    {
        $this->authorize('delete', $invoice);

        $this->logInvoiceAction($invoice, 'deleted', null, null, null, 'Invoice deleted by user');

        $invoice->delete();

        return redirect()->route('finance.invoices.index')
            ->withSuccess('Invoice deleted successfully.');
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{subtotal: float, tax_amount: float, total_amount: float, tax_percentage: float, line_items: array<int, array<string, mixed>>}
     */
    private function calculateInvoiceAmounts(array $validated): array
    {
        $calculator = new MalawiInvoiceTaxCalculator;
        $standardVatRate = (float) $this->invoiceDefaults()['default_tax_percentage'];
        $calculated = $calculator->calculate(
            $validated['line_items'],
            (float) $validated['discount_amount'],
            $standardVatRate,
        );

        if ((float) $validated['discount_amount'] > $calculated['subtotal']) {
            throw ValidationException::withMessages([
                'discount_amount' => 'The discount cannot exceed the invoice subtotal.',
            ]);
        }

        return $calculated;
    }

    /**
     * @return array{default_tax_percentage: float, payment_terms_days: int}
     */
    private function invoiceDefaults(): array
    {
        $defaults = Setting::getValue('finance.invoice.defaults', []);
        $defaults = is_array($defaults) ? $defaults : [];

        return [
            'default_tax_percentage' => (float) ($defaults['default_tax_percentage'] ?? 0) > 0
                ? (float) $defaults['default_tax_percentage']
                : MalawiInvoiceTaxCalculator::STANDARD_VAT_RATE,
            'payment_terms_days' => (int) ($defaults['payment_terms_days'] ?? 30),
        ];
    }

    /**
     * Mark invoice as sent
     */
    public function send(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $channels = $request->input('channels', ['email', 'whatsapp']);
        if (is_string($channels)) {
            $channels = explode(',', $channels);
        }

        $sentAny = false;

        // If we're sending via email, ensure status is NOT draft at template render time.
        $oldStatusBeforeEmail = null;
        $shouldRevertAfterEmailFailure = false;

        try {
            if (in_array('email', $channels)) {
                if ($invoice->status === 'draft') {
                    $oldStatusBeforeEmail = $invoice->status;
                    $invoice->markAsSent(); // status needs to be non-draft for the email template
                    $shouldRevertAfterEmailFailure = true;
                }

                if ($this->sendInvoiceEmail($invoice)) {
                    $sentAny = true;
                    $shouldRevertAfterEmailFailure = false;
                } else {
                    if ($shouldRevertAfterEmailFailure && $oldStatusBeforeEmail) {
                        $invoice->update(['status' => $oldStatusBeforeEmail]);
                        $shouldRevertAfterEmailFailure = false;
                    }
                }
            }
        } catch (\Throwable $e) {
            Log::warning('Invoice email send failed', ['invoice_id' => $invoice->id, 'error' => $e->getMessage()]);

            if ($shouldRevertAfterEmailFailure && $oldStatusBeforeEmail) {
                // Revert to avoid incorrectly marking sent when email actually failed
                $invoice->update(['status' => $oldStatusBeforeEmail]);
            }
        }

        try {
            if (in_array('whatsapp', $channels)) {
                if ($this->sendInvoiceWhatsApp($invoice)) {
                    $sentAny = true;
                }
            }
        } catch (\Throwable $e) {
            Log::warning('Invoice WhatsApp send failed', ['invoice_id' => $invoice->id, 'error' => $e->getMessage()]);
        }

        if ($sentAny) {
            // Mark sent if we didn't already mark it before email.
            if (!in_array($invoice->status, ['sent', 'paid'])) {
                $oldStatus = $invoice->status;
                $invoice->markAsSent();
                $this->logInvoiceAction($invoice, 'status_changed', 'status', $oldStatus, 'sent', 'Invoice sent via: ' . implode(', ', $channels));
            }

            return back()->withSuccess('Invoice sent.');
        }

        return back()->withWarning('No delivery channels configured or client has no contact details.');
    }

    /**
     * Return next invoice number suggestion.
     */
    public function nextNumber(): JsonResponse
    {
        return response()->json(['success' => true, 'invoice_number' => $this->generateInvoiceNumber()]);
    }

    /**
     * Suggest line items from client services (with custom_price fallback).
     */
    public function serviceLineItems(Request $request): JsonResponse
    {
        $request->validate([
            'client_id' => 'required|exists:clients,id',
        ]);

        $client = GuardClient::with(['services' => function ($q) {
            $q->where('active', true);
        }])->find($request->client_id);

        if (! $client) {
            return response()->json(['success' => true, 'items' => []]);
        }

        $items = [];
        foreach ($client->services as $service) {
            $unit = (float) ($service->pivot->custom_price ?? $service->monthly_price ?? 0);
            $qty = (int) ($service->pivot->quantity ?? 1);
            $items[] = [
                'description' => $service->name,
                'quantity' => $qty > 0 ? $qty : 1,
                'unit_price' => $unit,
            ];
        }

        // Always append one empty custom line item slot
        $items[] = [
            'description' => '',
            'quantity' => 1,
            'unit_price' => 0,
        ];

        return response()->json(['success' => true, 'items' => $items]);
    }

    private function generateInvoiceNumber(): string
    {
        $prefix = now()->format('Ym'); // e.g. 202511
        $last = Invoice::whereYear('invoice_date', now()->year)
            ->whereMonth('invoice_date', now()->month)
            ->orderByDesc('id')
            ->first();

        $seq = 0;
        if ($last && $last->invoice_number && preg_match('/INV-' . $prefix . '-(\d{4})/', $last->invoice_number, $m)) {
            $seq = (int) $m[1];
        }
        $seq++;

        return sprintf('INV-%s-%04d', $prefix, $seq);
    }

    private function sendInvoiceEmail(Invoice $invoice): bool
    {
        $invoice->loadMissing('user', 'lineItems', 'client');
        $to = $invoice->client_email ?: ($invoice->client->email ?? null);
        if (! $to) {
            Log::info('Invoice email not sent: no recipient email', ['invoice_id' => $invoice->id]);
            return false;
        }

        Mail::to($to)->send(new InvoiceMailable($invoice));

        return true;
    }

    /**
     * Determine whether WhatsApp Cloud API credentials are configured.
     */
    private function hasValidWhatsAppConfig(): bool
    {
        $token = config('services.whatsapp.meta.token');
        $phoneId = config('services.whatsapp.meta.phone_number_id');

        return ! empty($token) && ! empty($phoneId);
    }

    private function normalizeWhatsAppPhone(string $phone): string
    {
        $digits = preg_replace('/[^0-9]/', '', $phone) ?? '';
        if ($digits === '') {
            return '';
        }

        if (str_starts_with($phone, '+')) {
            return '+' . $digits;
        }

        if (str_starts_with($digits, '265') && strlen($digits) >= 12) {
            return '+' . $digits;
        }

        if (str_starts_with($digits, '0') && strlen($digits) >= 9) {
            return '+265' . substr($digits, 1);
        }

        return '+' . $digits;
    }

    private function sendInvoiceWhatsApp(Invoice $invoice): bool
    {
        $invoice->loadMissing('client');

        $toPhone = optional($invoice->client)->phone;

        if (! $toPhone) {
            Log::info('Invoice WhatsApp not sent: client has no phone', ['invoice_id' => $invoice->id]);
            return false;
        }

        if (! $this->hasValidWhatsAppConfig()) {
            Log::info('Invoice WhatsApp not sent: WhatsApp config missing', ['invoice_id' => $invoice->id]);
            return false;
        }

        $toPhone = $this->normalizeWhatsAppPhone((string) $toPhone);
        if ($toPhone === '') {
            Log::info('Invoice WhatsApp not sent: invalid client phone', ['invoice_id' => $invoice->id]);
            return false;
        }

        $token = config('services.whatsapp.meta.token');
        $phoneId = config('services.whatsapp.meta.phone_number_id');
        $apiVersion = config('services.whatsapp.meta.api_version', 'v18.0');

        $body = sprintf(
            "Invoice %s for %s is %s and due on %s. Total: MWK %s",
            $invoice->invoice_number,
            $invoice->client_name,
            $invoice->status === 'draft' ? 'SENT' : strtoupper($invoice->status),
            optional($invoice->due_date)->format('Y-m-d'),
            number_format((float) $invoice->total_amount, 2)
        );

        $url = sprintf('https://graph.facebook.com/%s/%s/messages', $apiVersion, $phoneId);
        $response = Http::withToken($token)->post($url, [
            'messaging_product' => 'whatsapp',
            'to' => $toPhone,
            'type' => 'text',
            'text' => ['body' => $body],
        ]);

        if (! $response->successful()) {
            Log::warning('Invoice WhatsApp API send failed', [
                'invoice_id' => $invoice->id,
                'status' => $response->status(),
                'response' => $response->json(),
            ]);
            return false;
        }

        return true;
    }

    /**
     * Mark invoice as paid
     */
    public function markPaid(Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $wasPaid = $invoice->status === 'paid';
        $oldStatus = $invoice->status;

        // markAsPaid() dispatches InvoicePaymentChanged, keeping the client
        // payment ledger in sync from a single code path (see §7.2).
        $invoice->markAsPaid();

        if (! $wasPaid) {
            $this->logInvoiceAction($invoice, 'status_changed', 'status', $oldStatus, 'paid', 'Invoice marked as paid');
        }

        return back()->withSuccess('Invoice marked as paid.');
    }

    /**
     * Cancel an invoice
     */
    public function cancel(Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        $oldStatus = $invoice->status;

        // markAsCancelled() reverses the client payment ledger entry when the
        // invoice was previously paid (see §7.2).
        $invoice->markAsCancelled();

        $this->logInvoiceAction($invoice, 'status_changed', 'status', $oldStatus, 'cancelled', 'Invoice cancelled');

        return back()->withSuccess('Invoice cancelled.');
    }

    /**
     * Record a partial payment on an invoice
     */
    public function recordPayment(Request $request, Invoice $invoice): RedirectResponse
    {
        $this->authorize('update', $invoice);

        // Prevent payments on cancelled invoices
        if ($invoice->status === 'cancelled') {
            return back()->withError('Cannot record payments on cancelled invoices.');
        }

        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01|max:' . $invoice->total_amount,
            'payment_date' => 'required|date',
            'payment_method' => 'nullable|string|in:cash,bank_transfer,cheque,mobile_money,paychangu,other',
            'reference' => 'nullable|string|max:255',
            'notes' => 'nullable|string',
        ]);

        // Calculate total payments already recorded
        $existingPayments = (float) ($invoice->payments()->sum('amount') ?? 0);
        $newTotal = $existingPayments + (float) $validated['amount'];

        // Create payment record
        $invoice->payments()->create([
            'amount' => $validated['amount'],
            'payment_date' => $validated['payment_date'],
            'payment_method' => $validated['payment_method'] ?? 'other',
            'reference' => strip_tags((string) ($validated['reference'] ?? '')),
            'notes' => strip_tags((string) ($validated['notes'] ?? '')),
            'recorded_by' => Auth::id(),
        ]);

        $this->logInvoiceAction($invoice, 'payment_recorded', null, null, null, "Payment of {$validated['amount']} recorded via {$validated['payment_method']}");

        // Send payment notification email
        try {
            $to = $invoice->client_email ?: ($invoice->client->email ?? null);
            if ($to) {
                Mail::to($to)->queue(new InvoicePaymentReceived($invoice, $validated['amount']));
            }
        } catch (\Throwable $e) {
            Log::warning('Invoice payment notification email failed', ['invoice_id' => $invoice->id, 'error' => $e->getMessage()]);
        }

        // Auto-update invoice status if fully paid
        if ($newTotal >= $invoice->total_amount) {
            if ($invoice->status !== 'paid') {
                $oldStatus = $invoice->status;
                // markAsPaid() dispatches InvoicePaymentChanged (see §7.2).
                $invoice->markAsPaid();
                $this->logInvoiceAction($invoice, 'status_changed', 'status', $oldStatus, 'paid', 'Auto-marked as paid after full payment received');
            }
        } elseif ($newTotal > 0 && $invoice->status === 'draft') {
            // Move to sent status if partial payment received
            $oldStatus = $invoice->status;
            $invoice->markAsSent();
            $this->logInvoiceAction($invoice, 'status_changed', 'status', $oldStatus, 'sent', 'Moved to sent after partial payment');
        }

        return back()->withSuccess('Payment recorded successfully.');
    }

    /**
     * Return the audit trail for an invoice (Phase 7.1).
     */
    public function auditLog(Request $request, Invoice $invoice): JsonResponse
    {
        $this->authorize('view', $invoice);

        $logs = $invoice->auditLogs()
            ->with('user:id,name')
            ->limit(200)
            ->get()
            ->map(fn (InvoiceAuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'field' => $log->field,
                'old_value' => $log->old_value,
                'new_value' => $log->new_value,
                'notes' => $log->notes,
                'user_name' => optional($log->user)->name,
                'created_at' => optional($log->created_at)->toIso8601String(),
            ]);

        return response()->json([
            'success' => true,
            'logs' => $logs,
        ]);
    }
}
