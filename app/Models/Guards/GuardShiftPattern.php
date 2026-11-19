<?php

namespace App\Models\Guards;

use App\Casts\DateOnly;
use App\Models\Shift;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A guard's standing shift pattern - the row that lets the roster build itself.
 *
 * A pattern says three things: which shift template supplies the times, which
 * site the guard works (null = follow their active assignment), and from when
 * it applies. Which *days* the guard works is deliberately not here - that is
 * `RotaResolver`'s job, via the guard's rota template, its default off day and
 * its per-date exceptions. Two answers to "is this guard off on Tuesday" is
 * exactly the defect the master plan's section 1 names.
 */
class GuardShiftPattern extends Model
{
    /** The shift types a pattern may carry, matching the `shifts` table's vocabulary. */
    public const SHIFT_TYPES = ['day', 'night', 'morning', 'evening', 'custom'];

    /**
     * Weekday names in this system's convention: 0 = Sunday .. 6 = Saturday.
     *
     * `guards.default_off_day` and `rota_template_days.weekday` both use it, and
     * `RotaResolver` derives the index with `dayOfWeekIso % 7`. The pattern UI
     * reads the same constant, so the day a form offers and the day the resolver
     * checks cannot drift apart.
     */
    public const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    protected $fillable = [
        'guard_id',
        'schedule_shift_id',
        'client_site_id',
        'shift_type',
        'effective_from',
        'effective_to',
        'is_active',
        'created_by',
        'notes',
    ];

    protected $casts = [
        'effective_from' => DateOnly::class,
        'effective_to' => DateOnly::class,
        'is_active' => 'boolean',
    ];

    /**
     * The guard this pattern belongs to.
     *
     * Named `guardRelation` rather than `guard`: Eloquent's base `Model` already
     * declares `guard(array $guarded)`, the inverse of `$fillable`, so a
     * `guard()` relation is a fatal signature clash the moment the class is
     * autoloaded. `Guards\Shift` carries the same name for the same reason.
     */
    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }

    /** The shift template supplying this pattern's working times. */
    public function scheduleShift(): BelongsTo
    {
        return $this->belongsTo(Shift::class, 'schedule_shift_id');
    }

    /** The pinned site, or null to follow the guard's active assignment. */
    public function clientSite(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** Patterns that cover a date: active, started, and not yet ended. */
    public function scopeCovering($query, string $date)
    {
        return $query->where('is_active', true)
            ->whereDate('effective_from', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('effective_to')->orWhereDate('effective_to', '>=', $date);
            });
    }

    /**
     * The in-memory form of `scopeCovering`.
     *
     * The scheduler loads every pattern that could touch a window in one query
     * and then asks each guard's patterns, day by day, which one is in force -
     * three hundred days of "is this pattern active" must not be three hundred
     * queries.
     */
    public function covers(string $date): bool
    {
        if (!$this->is_active) {
            return false;
        }

        $day = Carbon::parse($date)->toDateString();

        if ($this->effective_from && $this->effective_from->toDateString() > $day) {
            return false;
        }

        if ($this->effective_to && $this->effective_to->toDateString() < $day) {
            return false;
        }

        return true;
    }

    /** The pattern in force for a guard on a date, or null. */
    public static function forGuardOn(int $guardId, string $date): ?self
    {
        return static::query()
            ->with('scheduleShift')
            ->where('guard_id', $guardId)
            ->covering($date)
            ->orderByDesc('effective_from')
            ->first();
    }
}
