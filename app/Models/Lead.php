<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Lead extends Model
{
    protected $fillable = [
        'name',
        'email',
        'phone',
        'source',
        'status',
        'score',
        'assigned_to',
        'campaign_id',
        'notes',
        'converted_client_id',
        'converted_at',
    ];

    protected $casts = [
        'score' => 'integer',
        'converted_at' => 'datetime',
    ];

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(\App\Models\User::class, 'assigned_to');
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(\App\Models\MarketingCampaign::class, 'campaign_id');
    }

    /**
     * The client this lead became, once converted. Null until then, which is
     * what lets the pipeline tell a converted lead from an unconverted one.
     */
    public function convertedClient(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Client::class, 'converted_client_id');
    }

    /**
     * The pipeline stages, in funnel order. Single source of truth for the
     * controller payloads, the board columns and the per-stage scoring bonus.
     */
    public const STATUSES = ['new', 'contacted', 'qualified', 'converted', 'lost'];

    /** The stage a lead lands in once it has become a client. */
    public const STATUS_CONVERTED = 'converted';

    /**
     * The known lead sources, derived from the scoring weights so that any
     * source a user can pick is a source the scorer already understands.
     *
     * @return string[]
     */
    public static function sources(): array
    {
        return array_keys(self::SOURCE_SCORE_WEIGHTS);
    }

    /**
     * Weighted scores for each lead source. Missing/null sources get a low baseline.
     */
    public const SOURCE_SCORE_WEIGHTS = [
        'referral' => 30,
        'call' => 25,
        'event' => 20,
        'website' => 20,
        'social_media' => 15,
        'email' => 15,
        'sms' => 15,
        'other' => 10,
    ];

    /**
     * Status bonus - later funnel stages are worth more.
     */
    public const STATUS_SCORE_WEIGHTS = [
        'new' => 0,
        'contacted' => 10,
        'qualified' => 20,
        'converted' => 30,
        'lost' => 0,
    ];

    /**
     * Compute an automatic lead score (0-100) from source, contact completeness,
     * campaign linkage and funnel stage. Used to de-mystify the manual score and
     * let the pipeline surface the most promising leads automatically.
     */
    public function calculateScore(): int
    {
        $score = 0;

        // Source weighting
        $sourceKey = strtolower((string) $this->source);
        $score += self::SOURCE_SCORE_WEIGHTS[$sourceKey] ?? 10;

        // Contact completeness
        if (!empty($this->name)) {
            $score += 15;
        }
        if (!empty($this->email)) {
            $score += 25;
        }
        if (!empty($this->phone)) {
            $score += 20;
        }

        // Campaign linkage
        if (!empty($this->campaign_id)) {
            $score += 15;
        }

        // Funnel stage bonus
        $score += self::STATUS_SCORE_WEIGHTS[$this->status] ?? 0;

        return min(max($score, 0), 100);
    }
}
