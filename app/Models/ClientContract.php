<?php

namespace App\Models;

use App\Models\Guards\Client;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClientContract extends Model
{
    protected $table = 'client_contracts';

    protected $fillable = [
        'client_id',
        'title',
        'contract_file_path',
        'status',
        'sent_at',
        'signed_at',
        'expires_at',
        'renewed_from_id',
        'signed_by_name',
        'signed_by_ip',
        'notes',
        'signature_path',
        'signed_pdf_path',
        'signed_via',
        'decision',
        'reminded_at',
        'hard_copy_confirmed_at',
        'auto_renew',
        'terminated_at',
        'term_years',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
        'signed_at' => 'datetime',
        'expires_at' => 'datetime',
        'reminded_at' => 'datetime',
        'hard_copy_confirmed_at' => 'datetime',
        'terminated_at' => 'datetime',
        'auto_renew' => 'boolean',
        'term_years' => 'integer',
    ];

    /** Statuses that mean the client still owes a signing decision. */
    public const PENDING_STATUSES = ['draft', 'sent', 'reminded'];

    /** Decisions that have resolved the contract (no more prompting). */
    public const RESOLVED_DECISIONS = ['signed', 'hard_copy'];

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function renewedFrom(): BelongsTo
    {
        return $this->belongsTo(self::class, 'renewed_from_id');
    }

    public function renewals()
    {
        return $this->hasMany(self::class, 'renewed_from_id');
    }

    /**
     * Resolve the term length in years (defaults to the 1-year standard term).
     */
    public function getTermYears(): int
    {
        return (int) ($this->term_years ?: 1);
    }

    /**
     * Whether this agreement will auto-renew for another term on expiry.
     *
     * Per the standard agreement the contract renews automatically unless a
     * party terminates it with at least thirty (30) days' written notice.
     */
    public function shouldAutoRenew(): bool
    {
        if ($this->terminated_at !== null) {
            return false;
        }

        return (bool) $this->auto_renew;
    }

    /**
     * Get the days remaining until expiry.
     */
    public function daysRemaining(): ?int
    {
        if (!$this->expires_at) {
            return null;
        }
        return max(0, (int) now()->diffInDays($this->expires_at, false));
    }

    /**
     * Color code: green >60d, amber 30-60d, red <30d
     */
    public function expiryColor(): string
    {
        $days = $this->daysRemaining();
        if ($days === null || $days > 60) {
            return 'green';
        }
        if ($days >= 30) {
            return 'amber';
        }
        return 'red';
    }

    /**
     * Scope: active contracts (status = signed, not expired yet)
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'signed')
            ->where(function ($q) {
                $q->whereNull('expires_at')
                  ->orWhere('expires_at', '>', now());
            });
    }

    /**
     * Scope: contracts expiring within N days
     */
    public function scopeExpiringWithinDays($query, int $days)
    {
        return $query->where('status', 'signed')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now()->addDays($days))
            ->where('expires_at', '>', now());
    }

    /**
     * Scope: contracts that have already expired
     */
    public function scopeExpired($query)
    {
        return $query->where('status', 'signed')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now());
    }

    /**
     * Scope: signed contracts eligible for automatic renewal.
     */
    public function scopeAutoRenewalDue($query)
    {
        return $query->where('status', 'signed')
            ->where('auto_renew', true)
            ->whereNull('terminated_at')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now());
    }

    /**
     * Whether the client still owes a decision on this contract.
     *
     * True when no final decision has been recorded (decision is null) OR
     * when the client asked to be reminded later (remind_later) — the
     * contract re-prompts on the next login until signed or confirmed as a
     * hard copy.
     */
    public function isPendingDecision(): bool
    {
        if (in_array($this->decision, self::RESOLVED_DECISIONS, true)) {
            return false;
        }

        return in_array($this->status, self::PENDING_STATUSES, true);
    }

    /**
     * Record "remind me later".
     */
    public function markReminded(): void
    {
        $this->update([
            'decision' => 'remind_later',
            'status' => 'reminded',
            'reminded_at' => now(),
        ]);
    }

    /**
     * Record that the client confirmed a signed hard copy.
     *
     * $signedAt is the date the client states the paper copy was signed
     * (captured from the portal); $hard_copy_confirmed_at is the moment the
     * confirmation was recorded. When no date is supplied, the current
     * timestamp is used so history rows still carry a valid signed_at.
     */
    public function markHardCopy(?string $signedByName = null, ?string $signedAt = null): void
    {
        $this->update([
            'decision' => 'hard_copy',
            'status' => 'hard_copy',
            'signed_via' => 'hard_copy',
            'signed_by_name' => $signedByName ?: $this->signed_by_name,
            'signed_at' => $signedAt
                ? \Illuminate\Support\Carbon::parse($signedAt)
                : ($this->signed_at ?? now()),
            'hard_copy_confirmed_at' => now(),
        ]);
    }

    /**
     * Record a completed digital signature.
     *
     * The contract term runs for term_years from the date of signing and
     * expires_at is set accordingly (auto-renewal handled by the nightly
     * contracts:check-expiry command).
     */
    public function markSigned(array $attributes): void
    {
        $signedAt = now();

        if (empty($attributes['signed_at'])) {
            $attributes['signed_at'] = $signedAt;
        }

        if (empty($attributes['expires_at'])) {
            // 1 year from the date of signing (term_years applies on renewal).
            $attributes['expires_at'] = $signedAt->copy()->addYear()->endOfDay();
        }

        $this->update(array_merge($attributes, [
            'status' => 'signed',
            'decision' => 'signed',
            'signed_via' => 'digital',
        ]));
    }

    /**
     * Renew this contract for a new term of term_years, starting today.
     *
     * The original signed copy stays archived; the renewal keeps a link back
     * to it via renewed_from_id. The client's dashboard contract_end_date is
     * kept in sync so billing/status screens reflect the renewed term.
     *
     * @return static the newly created renewal
     */
    public function renew(): self
    {
        $client = $this->client;

        $term = $this->getTermYears();
        $startsAt = now();
        $expiresAt = $startsAt->copy()->addYears($term)->endOfDay();

        $renewal = $this->renewals()->create([
            'client_id' => $this->client_id,
            'title' => ($this->title ?: 'Security Services Agreement') . ' — Renewal',
            'contract_file_path' => $this->contract_file_path,
            'status' => 'signed',
            'decision' => 'signed',
            'signed_via' => 'auto_renewal',
            'sent_at' => $startsAt,
            'signed_at' => $startsAt,
            'signed_by_name' => $this->signed_by_name,
            'notes' => 'Automatically renewed from contract #' . $this->id
                . ' (auto-renewal on ' . $this->expires_at?->toDateString() . ').',
            'auto_renew' => $this->shouldAutoRenew(),
            'term_years' => $term,
            'expires_at' => $expiresAt,
        ]);

        // Keep the client record's contract window in sync so the dashboard's
        // contract status ("days remaining") reflects the current term.
        if ($client) {
            $client->update([
                'contract_start_date' => $startsAt->toDateString(),
                'contract_end_date' => $expiresAt->toDateString(),
            ]);
        }

        return $renewal;
    }
}
