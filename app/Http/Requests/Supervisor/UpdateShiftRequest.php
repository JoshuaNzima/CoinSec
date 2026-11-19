<?php

namespace App\Http\Requests\Supervisor;

/**
 * Validates editing a shift from the supervisor surface.
 *
 * Supervisor Improvement Plan, Phase 3.2. The only rule that differs from
 * StoreShiftRequest is the overlap check: an edit must not flag the shift being
 * edited as clashing with itself, so the route's shift id is excluded.
 */
class UpdateShiftRequest extends ShiftRequest
{
    protected function excludeShiftId(): ?int
    {
        $shiftId = (int) $this->route('shift');

        return $shiftId > 0 ? $shiftId : null;
    }
}
