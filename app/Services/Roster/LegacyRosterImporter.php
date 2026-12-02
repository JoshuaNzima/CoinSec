<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\Guards\GuardShiftPattern;
use App\Models\ReliefBundle;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\SiteShiftRequirement;
use App\Models\Guards\ClientSite;
use App\Models\Shift as ShiftTemplate;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * One-time conversion from the old pattern model to the new one.
 *
 *  1. Each permanent guard's active shift pattern becomes a weekly schedule
 *     (site, shift, off weekday). Guards that already have a schedule are left alone.
 *  2. Each active site that has the old single "guards required" number and no
 *     per-shift requirements gets them seeded from how it is staffed today.
 *     Seeded rows are marked unconfirmed so an operator checks them once.
 *  3. Relief bundles are NOT converted: they were built from sites, the new groups
 *     are built from guards, and the planner suggests the batches. They are counted
 *     so nothing is forgotten.
 */
final class LegacyRosterImporter
{
    /**
     * @return array{schedules_created: int, skipped: list<array<string, mixed>>, requirements_created: int, bundles_not_converted: int}
     */
    public function run(bool $dryRun = false): array
    {
        $result = ['schedules_created' => 0, 'skipped' => [], 'requirements_created' => 0, 'bundles_not_converted' => 0];

        DB::beginTransaction();

        try {
            $this->importSchedules($result);
            $this->seedRequirements($result);
            $result['bundles_not_converted'] = ReliefBundle::query()->count();
        } catch (\Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        $dryRun ? DB::rollBack() : DB::commit();

        return $result;
    }

    /** @param array<string, mixed> $result */
    private function importSchedules(array &$result): void
    {
        $patterns = GuardShiftPattern::query()
            ->where('is_active', true)
            ->orderByDesc('effective_from')
            ->get()
            ->unique('guard_id')
            ->keyBy('guard_id');

        $haveSchedule = GuardSchedule::query()->pluck('guard_id')->map(fn ($id) => (int) $id)->flip();

        Guard::query()
            ->where('status', 'active')
            ->where('guard_type', 'permanent')
            ->orderBy('id')
            ->get()
            ->each(function (Guard $guard) use ($patterns, $haveSchedule, &$result): void {
                if ($haveSchedule->has((int) $guard->id)) {
                    return;
                }

                $pattern = $patterns->get($guard->id);
                if ($pattern === null || $pattern->schedule_shift_id === null) {
                    $result['skipped'][] = ['guard_id' => $guard->id, 'name' => $guard->name, 'reason' => 'no shift pattern'];

                    return;
                }

                $siteId = $pattern->client_site_id
                    ?? GuardAssignment::query()->where('guard_id', $guard->id)->where('is_active', true)->orderByDesc('id')->value('client_site_id');
                if ($siteId === null) {
                    $result['skipped'][] = ['guard_id' => $guard->id, 'name' => $guard->name, 'reason' => 'no site'];

                    return;
                }

                // The old model stored 0 = Sunday .. 6 = Saturday; the new one is ISO (7 = Sunday).
                $legacyOff = $guard->default_off_day;
                if ($legacyOff === null) {
                    $result['skipped'][] = ['guard_id' => $guard->id, 'name' => $guard->name, 'reason' => 'no weekly off day set'];

                    return;
                }

                GuardSchedule::create([
                    'guard_id' => $guard->id,
                    'client_site_id' => (int) $siteId,
                    'schedule_shift_id' => (int) $pattern->schedule_shift_id,
                    'off_weekday' => (int) $legacyOff === 0 ? 7 : (int) $legacyOff,
                    'effective_from' => Carbon::parse((string) $pattern->effective_from)->toDateString(),
                    'effective_to' => $pattern->effective_to ? Carbon::parse((string) $pattern->effective_to)->toDateString() : null,
                ]);
                $result['schedules_created']++;
            });
    }

    /** @param array<string, mixed> $result */
    private function seedRequirements(array &$result): void
    {
        $today = Carbon::today()->toDateString();

        $staffed = GuardSchedule::query()
            ->covering($today)
            ->whereHas('guardRelation', fn ($q) => $q->where('status', 'active')->where('guard_type', 'permanent'))
            ->get()
            ->unique('guard_id')
            ->groupBy('client_site_id');

        $defaultTemplateId = ShiftTemplate::query()
            ->where('is_global', true)->where('status', 'active')
            ->orderByRaw("CASE WHEN shift_type = 'day' THEN 0 ELSE 1 END")
            ->orderBy('id')
            ->value('id');

        ClientSite::query()
            ->where('status', 'active')
            ->where('required_guards', '>', 0)
            ->whereDoesntHave('shiftRequirements')
            ->get()
            ->each(function (ClientSite $site) use ($staffed, $defaultTemplateId, &$result): void {
                $perTemplate = ($staffed->get($site->id) ?? collect())->countBy('schedule_shift_id')->all();
                $required = (int) $site->required_guards;

                if ($perTemplate === []) {
                    if ($defaultTemplateId === null) {
                        return;
                    }
                    $perTemplate = [(int) $defaultTemplateId => $required];
                } else {
                    // Staffing sets the split; any shortfall against the contract goes to the biggest shift.
                    $shortfall = $required - array_sum($perTemplate);
                    if ($shortfall > 0) {
                        arsort($perTemplate);
                        $perTemplate[array_key_first($perTemplate)] += $shortfall;
                    }
                }

                foreach ($perTemplate as $templateId => $count) {
                    SiteShiftRequirement::create([
                        'client_site_id' => $site->id,
                        'schedule_shift_id' => (int) $templateId,
                        'guards_required' => (int) $count,
                        'confirmed' => false,
                    ]);
                    $result['requirements_created']++;
                }
            });
    }
}
