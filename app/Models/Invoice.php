<?php

namespace App\Models;

use App\Events\InvoicePaymentChanged;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\Guards\Client as GuardClient;
use Illuminate\Database\Eloquent\SoftDeletes;

class Invoice extends Model
{
    use SoftDeletes;
    protected $fillable = [
        'invoice_number',
        'user_id',
        'client_id',
        'client_name',
        'client_email',
        'subtotal',
        'tax_amount',
        'tax_percentage',
        'discount_amount',
        'total_amount',
        'invoice_date',
        'due_date',
        'billing_year',
        'billing_month',
        'description',
        'status',
        'notes',
    ];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'tax_percentage' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'total_amount' => 'decimal:2',
        'invoice_date' => 'datetime',
        'due_date' => 'datetime',
        'billing_year' => 'integer',
        'billing_month' => 'integer',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the user who created this invoice
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the guarding client associated with this invoice, when applicable
     */
    public function client(): BelongsTo
    {
        return $this->belongsTo(GuardClient::class, 'client_id');
    }

    /**
     * Get line items for this invoice
     */
    public function lineItems(): HasMany
    {
        return $this->hasMany(InvoiceLineItem::class);
    }

    /**
     * Get payments recorded for this invoice
     */
    public function payments(): HasMany
    {
        return $this->hasMany(InvoicePayment::class)->orderBy('payment_date', 'desc');
    }

    /**
     * Get audit logs for this invoice
     */
    public function auditLogs(): HasMany
    {
        return $this->hasMany(InvoiceAuditLog::class)->orderBy('created_at', 'desc');
    }

    /**
     * Scope to filter invoices by status
     */
    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    /**
     * Scope to filter unpaid invoices
     */
    public function scopeUnpaid($query)
    {
        return $query->whereIn('status', ['draft', 'sent', 'overdue']);
    }

    /**
     * Scope to filter paid invoices
     */
    public function scopePaid($query)
    {
        return $query->where('status', 'paid');
    }

    /**
     * Scope to filter overdue invoices
     */
    public function scopeOverdue($query)
    {
        return $query->where('status', 'overdue')
            ->where('due_date', '<', now());
    }

    /**
     * Scope to filter by date range
     */
    public function scopeByDateRange($query, $startDate, $endDate)
    {
        return $query->whereBetween('invoice_date', [$startDate, $endDate]);
    }

    /**
     * Check if invoice is overdue
     */
    public function isOverdue(): bool
    {
        return $this->status !== 'paid' && $this->due_date < now();
    }

    /**
     * Mark invoice as sent
     */
    public function markAsSent(): void
    {
        $this->update(['status' => 'sent']);
    }

    /**
     * Mark invoice as paid.
     *
     * This is the single convergence point for every payment source — manual
     * finance actions, gateway webhooks, background verification jobs and the
     * client portal callback. Dispatching the ledger event here means no caller
     * can forget to sync the client payment ledger (see §7.2).
     */
    public function markAsPaid(): void
    {
        $wasPaid = $this->status === 'paid';

        $this->update(['status' => 'paid']);

        if (! $wasPaid) {
            InvoicePaymentChanged::dispatch($this, 'add');
        }
    }

    /**
     * Mark invoice as cancelled.
     *
     * Reverses the client payment ledger entry when a previously paid invoice
     * is cancelled, mirroring the dispatch in markAsPaid().
     */
    public function markAsCancelled(): void
    {
        $wasPaid = $this->status === 'paid';

        $this->update(['status' => 'cancelled']);

        if ($wasPaid) {
            InvoicePaymentChanged::dispatch($this, 'remove');
        }
    }
}
