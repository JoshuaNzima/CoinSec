<?php

namespace App\Services\Roster;

use App\Models\Guards\ClientSite;
use App\Models\Roster\SiteShiftRequirement;
use Illuminate\Support\Facades\DB;

/**
 * Saves what a site needs per shift, and keeps the legacy single
 * `client_sites.required_guards` number equal to the sum of the standing
 * (undated) rows so every screen that still reads it stays correct.
 */
final class SiteRequirementService
{
    /**
     * Replace a site's requirements.
     *
     * @param  list<array{schedule_shift_id: int, guards_required: int, starts_on?: string|null, ends_on?: string|null}>  $rows
     */
    public function sync(ClientSite $site, array $rows, ?int $userId = null): void
    {
        DB::transaction(function () use ($site, $rows, $userId): void {
            SiteShiftRequirement::query()->where('client_site_id', $site->id)->delete();

            $standing = 0;

            foreach ($rows as $row) {
                $required = (int) ($row['guards_required'] ?? 0);
                $startsOn = ($row['starts_on'] ?? null) ?: null;
                $endsOn = ($row['ends_on'] ?? null) ?: null;

                // A blank standing row is just an unfilled shift; nothing to store.
                if ($required <= 0 && $startsOn === null && $endsOn === null) {
                    continue;
                }

                SiteShiftRequirement::create([
                    'client_site_id' => $site->id,
                    'schedule_shift_id' => (int) $row['schedule_shift_id'],
                    'guards_required' => $required,
                    'starts_on' => $startsOn,
                    'ends_on' => $endsOn,
                    'confirmed' => true,
                    'created_by' => $userId,
                ]);

                if ($startsOn === null && $endsOn === null) {
                    $standing += $required;
                }
            }

            if ($standing > 0 && (int) $site->required_guards !== $standing) {
                $site->required_guards = $standing;
                $site->save();
            }
        });
    }
}
