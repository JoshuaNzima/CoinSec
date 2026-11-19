<?php

namespace App\Casts;

use Carbon\Carbon;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * Store a date column as `Y-m-d` and hand it back as a Carbon.
 *
 * Eloquent's built-in `date` cast writes through `fromDateTime()`, which formats
 * with the connection's timestamp format (`Y-m-d H:i:s`). On MySQL a DATE column
 * truncates that back to a date, so the difference never shows; on SQLite - the
 * test database - the time part is kept, and a column meant to hold a date
 * starts failing `assertDatabaseHas` and, more seriously, the
 * `(guard_id, effective_from)` unique index stops matching a date the form
 * resubmits, so a duplicate slips past validation and dies on the constraint.
 *
 * This cast makes the storage format explicit and portable: `Y-m-d` in, Carbon
 * out.
 *
 * @implements CastsAttributes<Carbon|null, Carbon|string|null>
 */
class DateOnly implements CastsAttributes
{
    /**
     * A stored `Y-m-d` (or legacy datetime) string as a start-of-day Carbon.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): ?Carbon
    {
        if ($value === null || $value === '') {
            return null;
        }

        return Carbon::parse($value)->startOfDay();
    }

    /**
     * Any parseable date value as a `Y-m-d` string for storage.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return Carbon::parse($value)->toDateString();
    }
}
