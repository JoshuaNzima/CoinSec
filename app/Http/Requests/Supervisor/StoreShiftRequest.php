<?php

namespace App\Http\Requests\Supervisor;

/**
 * Validates scheduling a shift from the supervisor surface.
 *
 * Supervisor Improvement Plan, Phase 3.2. Everything specific to booking a new
 * shift lives in the parent, so this class exists only to name the intent.
 * Status is deliberately not accepted from the client: a new shift is always
 * 'scheduled', and only start() / end() / cancel() move it on.
 */
class StoreShiftRequest extends ShiftRequest
{
}
