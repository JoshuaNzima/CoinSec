<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\ReliefBundle;
use App\Models\ReliefBundleSite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ReliefBundleController extends Controller
{
    public function index(Request $request)
    {
        $bundles = ReliefBundle::query()
            ->with(['reliever:id,name,employee_id', 'sites.site:id,name'])
            ->with('shiftTime:id,name,shift_type,start_time,end_time')
            ->whereHas('reliever', fn ($query) => $query
                ->where('guard_type', 'reliever')
                ->where('status', 'active'))
            ->orderBy('name')
            ->get()
            ->map(fn (ReliefBundle $bundle) => [
                'id' => (int) $bundle->id,
                'name' => (string) $bundle->name,
                'reliever_guard_id' => (int) $bundle->reliever_guard_id,
                'reliever_name' => $bundle->reliever?->name,
                'shift_time' => $bundle->shiftTime ? [
                    'id' => (int) $bundle->shiftTime->id,
                    'name' => (string) $bundle->shiftTime->name,
                    'shift_type' => (string) ($bundle->shiftTime->shift_type ?? 'custom'),
                    'start_time' => $this->clock($bundle->shiftTime->start_time),
                    'end_time' => $this->clock($bundle->shiftTime->end_time),
                ] : null,
                'sites' => $bundle->sites
                    ->map(fn (ReliefBundleSite $site) => [
                        'id' => (int) $site->site?->id,
                        'name' => (string) $site->site?->name,
                    ])
                    ->filter(fn (array $site) => $site['id'] > 0)
                    ->values(),
            ]);

        return response()->json(['success' => true, 'bundles' => $bundles]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        DB::transaction(function () use ($data, $request): void {
            $guard = Guard::query()->lockForUpdate()->findOrFail($data['reliever_guard_id']);
            $this->ensureUnassignedReliever($guard, null);

            $bundle = ReliefBundle::create([
                'name' => $data['name'],
                'reliever_guard_id' => $guard->id,
                'schedule_shift_id' => $data['schedule_shift_id'],
                'created_by' => $request->user()?->id,
            ]);

            $this->syncSites($bundle, $data['site_ids']);
        });

        return back()->with('success', 'Reliever sites saved.');
    }

    public function update(Request $request, ReliefBundle $bundle)
    {
        $data = $this->validated($request, $bundle);

        DB::transaction(function () use ($data, $bundle): void {
            $guard = Guard::query()->lockForUpdate()->findOrFail($data['reliever_guard_id']);
            $this->ensureUnassignedReliever($guard, (int) $bundle->id);

            $bundle->update([
                'name' => $data['name'],
                'reliever_guard_id' => $guard->id,
                'schedule_shift_id' => $data['schedule_shift_id'],
            ]);
            $this->syncSites($bundle, $data['site_ids']);
        });

        return back()->with('success', 'Reliever sites updated.');
    }

    public function destroy(ReliefBundle $bundle)
    {
        $bundle->delete();

        return back()->with('success', 'Reliever site list removed.');
    }

    /**
     * @return array{name:string,reliever_guard_id:int,schedule_shift_id:int,site_ids:array<int,int>}
     */
    private function validated(Request $request, ?ReliefBundle $bundle = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'reliever_guard_id' => [
                'required',
                'integer',
                Rule::exists('guards', 'id')->where('guard_type', 'reliever')->where('status', 'active'),
                Rule::unique('relief_bundles', 'reliever_guard_id')->ignore($bundle?->id),
            ],
            'schedule_shift_id' => [
                'required',
                'integer',
                Rule::exists('schedule_shifts', 'id')
                    ->where('status', 'active')
                    ->where('is_global', true),
            ],
            'site_ids' => ['required', 'array', 'min:1', 'max:6'],
            'site_ids.*' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('client_sites', 'id')->where('status', 'active'),
            ],
        ]);
    }

    private function clock(?string $value): ?string
    {
        return $value ? substr($value, 0, 5) : null;
    }

    private function ensureUnassignedReliever(Guard $guard, ?int $exceptBundleId): void
    {
        if ($guard->guard_type !== 'reliever' || $guard->status !== 'active') {
            throw ValidationException::withMessages([
                'reliever_guard_id' => 'Only active relievers can have site lists.',
            ]);
        }

        $hasBundle = ReliefBundle::query()
            ->where('reliever_guard_id', $guard->id)
            ->when($exceptBundleId, fn ($query) => $query->where('id', '!=', $exceptBundleId))
            ->exists();

        if ($hasBundle) {
            throw ValidationException::withMessages([
                'reliever_guard_id' => 'Each reliever can have only one site list.',
            ]);
        }
    }

    /**
     * @param  array<int, int>  $siteIds
     */
    private function syncSites(ReliefBundle $bundle, array $siteIds): void
    {
        ReliefBundleSite::query()->where('relief_bundle_id', $bundle->id)->delete();

        foreach (array_values($siteIds) as $index => $siteId) {
            ReliefBundleSite::create([
                'relief_bundle_id' => $bundle->id,
                'client_site_id' => $siteId,
                'position' => $index + 1,
            ]);
        }
    }
}
