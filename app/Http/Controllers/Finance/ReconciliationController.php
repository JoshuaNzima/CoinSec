<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Jobs\VerifyPayChanguTransactionJob;
use App\Models\InvoiceAuditLog;
use App\Models\InvoicePayment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

/**
 * Gateway payment reconciliation (Phase 10.4).
 *
 * Surfaces gateway payments that are still pending or failed and gives finance
 * staff a manual override when a webhook never arrives: re-verify with the
 * gateway, mark paid, or mark failed. Every override is written to the invoice
 * audit log so the automated and manual paths stay auditable.
 */
class ReconciliationController extends Controller
{
    /** Statuses a finance user may filter by. */
    private const SELECTABLE_STATUSES = ['pending', 'failed', 'success', 'all'];

    /**
     * List gateway payments awaiting reconciliation.
     */
    public function index(Request $request): InertiaResponse
    {
        $status = (string) $request->query('status', 'pending');
        if (! in_array($status, self::SELECTABLE_STATUSES, true)) {
            $status = 'pending';
        }

        $gateway = (string) $request->query('gateway', 'all');
        $search = trim((string) $request->query('search', ''));

        $query = InvoicePayment::query()
            ->with([
                'invoice:id,invoice_number,client_name,total_amount,status',
                'recordedBy:id,name',
            ])
            ->whereNotNull('gateway_name')
            ->orderByDesc('created_at');

        if ($status === 'all') {
            // no status filter
        } elseif ($status === 'success') {
            $query->where('gateway_status', 'success');
        } else {
            $query->where('gateway_status', $status);
        }

        if ($gateway !== 'all') {
            $query->where('gateway_name', $gateway);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('gateway_reference', 'like', '%' . $search . '%')
                    ->orWhere('gateway_transaction_id', 'like', '%' . $search . '%')
                    ->orWhereHas('invoice', function ($invoiceQuery) use ($search) {
                        $invoiceQuery->where('invoice_number', 'like', '%' . $search . '%')
                            ->orWhere('client_name', 'like', '%' . $search . '%');
                    });
            });
        }

        $payments = $query->paginate(20)->withQueryString();

        $summaryQuery = InvoicePayment::query()->whereNotNull('gateway_name');

        $summary = [
            'pending' => (clone $summaryQuery)->where('gateway_status', 'pending')->count(),
            'failed' => (clone $summaryQuery)->where('gateway_status', 'failed')->count(),
            'pending_amount' => (float) (clone $summaryQuery)->where('gateway_status', 'pending')->sum('amount'),
            'failed_amount' => (float) (clone $summaryQuery)->where('gateway_status', 'failed')->sum('amount'),
        ];

        $gateways = InvoicePayment::query()
            ->whereNotNull('gateway_name')
            ->distinct()
            ->orderBy('gateway_name')
            ->pluck('gateway_name')
            ->values();

        return Inertia::render('Finance/Reconciliation/Index', [
            'payments' => $payments,
            'summary' => $summary,
            'gateways' => $gateways,
            'filters' => [
                'status' => $status,
                'gateway' => $gateway,
                'search' => $search,
            ],
        ]);
    }

    /**
     * Ask the gateway to re-verify a payment (background job).
     */
    public function verify(InvoicePayment $payment): RedirectResponse
    {
        $this->ensureCanManage();

        $reference = $payment->gateway_reference ?: $payment->gateway_transaction_id;

        if (! $reference) {
            return back()->withError('This payment has no gateway reference to verify.');
        }

        if (! $payment->invoice) {
            return back()->withError('This payment is not linked to an invoice.');
        }

        VerifyPayChanguTransactionJob::dispatch((string) $reference, (int) $payment->invoice_id);

        InvoiceAuditLog::log(
            $payment->invoice_id,
            (int) Auth::id(),
            'payment_verified',
            null,
            $payment->gateway_status,
            $payment->gateway_status,
            'Re-verification requested for gateway payment #' . $payment->id . ' (ref: ' . $reference . ')'
        );

        return back()->withSuccess('Verification requested. The payment status will update shortly.');
    }

    /**
     * Manually mark a gateway payment as settled.
     */
    public function markPaid(Request $request, InvoicePayment $payment): RedirectResponse
    {
        $this->ensureCanManage();

        $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        $invoice = $payment->invoice;

        if (! $invoice) {
            return back()->withError('This payment is not linked to an invoice.');
        }

        $previousStatus = $payment->gateway_status;

        $payment->gateway_status = 'success';
        if (! $payment->gateway_paid_at) {
            $payment->gateway_paid_at = now();
        }
        if ((float) $payment->amount <= 0) {
            $payment->amount = (float) $invoice->total_amount;
        }
        $payment->save();

        if ($invoice->status !== 'paid') {
            // markAsPaid() dispatches InvoicePaymentChanged (see §7.2).
            $invoice->markAsPaid();
        }

        InvoiceAuditLog::log(
            $invoice->id,
            (int) Auth::id(),
            'payment_marked_paid',
            'gateway_status',
            $previousStatus,
            'success',
            'Manually settled gateway payment #' . $payment->id
                . ($request->filled('reason') ? ' — ' . strip_tags((string) $request->input('reason')) : '')
        );

        Log::info('Reconciliation: gateway payment manually marked paid', [
            'payment_id' => $payment->id,
            'invoice_id' => $invoice->id,
            'user_id' => Auth::id(),
        ]);

        return back()->withSuccess('Payment marked as paid and the invoice settled.');
    }

    /**
     * Manually mark a gateway payment as failed.
     */
    public function markFailed(Request $request, InvoicePayment $payment): RedirectResponse
    {
        $this->ensureCanManage();

        $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        $previousStatus = $payment->gateway_status;

        $payment->gateway_status = 'failed';
        $payment->save();

        if ($payment->invoice_id) {
            InvoiceAuditLog::log(
                $payment->invoice_id,
                (int) Auth::id(),
                'payment_marked_failed',
                'gateway_status',
                $previousStatus,
                'failed',
                'Manually marked gateway payment #' . $payment->id . ' as failed'
                    . ($request->filled('reason') ? ' — ' . strip_tags((string) $request->input('reason')) : '')
            );
        }

        Log::info('Reconciliation: gateway payment manually marked failed', [
            'payment_id' => $payment->id,
            'user_id' => Auth::id(),
        ]);

        return back()->withSuccess('Payment marked as failed.');
    }

    /**
     * Guard manual overrides to finance staff only.
     */
    private function ensureCanManage(): void
    {
        $user = Auth::user();

        $allowed = false;
        if ($user) {
            try {
                $allowed = $user->hasAnyRole(['super_admin', 'admin', 'finance_officer', 'accountant', 'finance', 'accounting'])
                    || $user->can('finance.manage');
            } catch (\Throwable $e) {
                $allowed = false;
            }
        }

        abort_unless($allowed, 403);
    }
}
