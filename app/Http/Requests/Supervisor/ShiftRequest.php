<?php

namespace App\Http\Requests\Supervisor;

use App\Models\Guards\Shift as GuardShift;
use App\Services\RotaResolver;
use App\Services\SupervisorPickerService;
use Carbon\Carbon;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Shared rules for the supervisor shift surface.
 *
 * Supervisor Improvement Plan, Phase 3.2 and 3.3. Store and Update both extend
 * this so the guard-pool rule, the site-ownership rule, the off-day rule and the
 * overlap rule have exactly one definition.
 *
 * There are only two shift types - day and night - and the window each one books
 * comes from `config/shifts.php`. Times are never accepted from the client, so
 * there is nothing to normalise on the way in and no way to book a 20-minute
 * shift by accident (decision 6, added 2026-09-16).
 *
 * Scope is enforced in authorize() rather than as a validation rule, matching
 * the Phase 2 incident requests: a guard or site outside the caller's managed
 * pool is a hard 403, never a silently accepted row.
 */
abstract class ShiftRequest extends FormRequest
{
    public const MAX_INSTRUCTIONS = 5000;

    public const MAX_NOTES = 2000;

    /**
     * The configured shift types, in display order.
     *
     * @return array<int, string>
     */
    public static function typeKeys(): array
    {
        return array_keys((array) config('shifts.types', []));
    }

    /**
     * The shift types with their derived windows, ready for a picker.
     *
     * @return array<int, array<string, string>>
     */
    public static function typeOptions(): array
    {
        $options = [];

        foreach ((array) config('shifts.types', []) as $key => $type) {
            $options[] = [
                'value' => (string) $key,
                'label' => (string) ($type['label'] ?? ucfirst((string) $key)),
                'start_time' => (string) ($type['start_time'] ?? ''),
                'end_time' => (string) ($type['end_time'] ?? ''),
            ];
        }

        return $options;
    }

    /**
     * Assert the payload only touches the caller's own guard pool and sites.
     */
    public function authorize(): bool
    {
        $user = $this->user();

        if ($user === null) {
            return false;
        }

        $picker = app(SupervisorPickerService::class);

        $guardId = $this->input('guard_id');

        if ($guardId !== null && $guardId !== '') {
            if (! in_array((int) $guardId, $picker->managedGuardIds($user), true)) {
                throw new AuthorizationException(
                    'You can only schedule guards assigned to you.'
                );
            }
        }

        $siteId = $this->input('client_site_id');

        if ($siteId !== null && $siteId !== '') {
            $siteIsManaged = in_array(
                (int) $siteId,
                $picker->managedSiteIds($user),
                true
            );

            // A shift may sit at any site the guard is already posted to, but a
            // brand-new assignment may only ever point at a managed site.
            if (! $siteIsManaged
                && ! in_array((int) $siteId, $picker->schedulableSiteIds($user), true)) {
                throw new AuthorizationException('That site is not within your scope.');
            }

            if ($this->boolean('assign_site') && ! $siteIsManaged) {
                throw new AuthorizationException(
                    'You can only assign guards to sites you manage.'
                );
            }
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'guard_id' => ['required', 'integer', Rule::exists('guards', 'id')->where('status', 'active')],
            'client_site_id' => ['required', 'integer', Rule::exists('client_sites', 'id')],
            'date' => ['required', 'date', $this->offDayRule()],
            'shift_type' => ['required', Rule::in(self::typeKeys()), $this->overlapRule()],
            'instructions' => ['nullable', 'string', 'max:' . self::MAX_INSTRUCTIONS],
            'notes' => ['nullable', 'string', 'max:' . self::MAX_NOTES],
            'assign_site' => ['sometimes', 'boolean'],
            'assignment_type' => ['nullable', Rule::in(['permanent', 'temporary'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'guard_id.required' => 'Choose a guard to schedule.',
            'client_site_id.required' => 'Choose the site this shift covers.',
            'date.date' => 'Enter a valid shift date.',
            'shift_type.required' => 'Choose a day or a night shift.',
            'shift_type.in' => 'Choose a day or a night shift.',
        ];
    }

    /**
     * The window the chosen type books on the given date, with the end rolled
     * onto the next day when it is not after the start (which is how the night
     * shift lands on the following morning).
     *
     * Only call this after validation has passed - it trusts the two fields.
     *
     * @param  array<string, mixed>  $validated
     * @return array{start: Carbon, end: Carbon}
     */
    public function normalisedWindow(array $validated): array
    {
        return $this->windowFor(
            (string) $validated['shift_type'],
            (string) $validated['date']
        );
    }

    /**
     * The shift being edited, so its own row never counts as an overlap.
     * Store returns null; Update overrides it with the route's shift id.
     */
    protected function excludeShiftId(): ?int
    {
        return null;
    }

    /**
     * Reject a date the guard is rostered off. Uses the platform RotaResolver so
     * template off-days, guard rota exceptions and legacy off-days all count.
     */
    protected function offDayRule(): \Closure
    {
        return function (string $attribute, mixed $value, \Closure $fail): void {
            $guardId = (int) $this->input('guard_id');

            if ($guardId <= 0 || ! is_string($value) || ! Carbon::hasFormat($value, 'Y-m-d')) {
                return;
            }

            $dayStatus = app(RotaResolver::class)->getDayStatus($guardId, $value);

            if (! empty($dayStatus['is_off'])) {
                $fail('The guard is off on that date.');
            }
        };
    }

    /**
     * Reject a window that collides with another shift for the same guard.
     * Delegates to the model scope so the rule and the model's own saving-time
     * guard share one definition of "overlapping".
     */
    protected function overlapRule(): \Closure
    {
        return function (string $attribute, mixed $value, \Closure $fail): void {
            $window = $this->windowFromInput();

            if ($window === null) {
                return;
            }

            $guardId = (int) $this->input('guard_id');

            if ($guardId <= 0) {
                return;
            }

            if (GuardShift::hasOverlap($guardId, $window['start'], $window['end'], $this->excludeShiftId())) {
                $fail('Overlapping shift for this guard.');
            }
        };
    }

    /**
     * The window the request describes, or null when the date or the type is
     * missing or malformed.
     *
     * Returning null instead of guessing lets each field rule own its own error
     * message; this rule must never be the one that reports a bad type or date.
     *
     * @return array{start: Carbon, end: Carbon}|null
     */
    private function windowFromInput(): ?array
    {
        $date = $this->input('date');
        $type = $this->input('shift_type');

        if (! is_string($date) || ! Carbon::hasFormat($date, 'Y-m-d')) {
            return null;
        }

        if (! is_string($type) || ! array_key_exists($type, (array) config('shifts.types', []))) {
            return null;
        }

        return $this->windowFor($type, $date);
    }

    /**
     * Combine the date with the configured times for one shift type.
     *
     * @return array{start: Carbon, end: Carbon}
     */
    private function windowFor(string $type, string $date): array
    {
        $config = config("shifts.types.{$type}");

        if (! is_array($config) || ! isset($config['start_time'], $config['end_time'])) {
            throw ValidationException::withMessages([
                'shift_type' => 'That shift type is not configured.',
            ]);
        }

        $start = Carbon::parse("{$date} {$config['start_time']}:00");
        $end = Carbon::parse("{$date} {$config['end_time']}:00");

        if ($end->lessThanOrEqualTo($start)) {
            $end->addDay();
        }

        return ['start' => $start, 'end' => $end];
    }
}
