<?php

namespace App\Services;

use App\Models\AssetHandover;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Central service for asset handover tracking.
 *
 * Encapsulates the outstanding/returned handover queries that are shared
 * across the Assets, Control Room and Super Admin dashboards so the same
 * aggregation is not re-implemented in each controller.
 */
class HandoverService
{
    /**
     * Outstanding handovers (assets checked out but not yet returned).
     */
    public function outstanding(): int
    {
        return AssetHandover::whereNull('returned_at')->count();
    }

    /**
     * Open handovers for a given asset type, keyed by asset id.
     *
     * Shared by the vehicle and equipment list pages so the badge payload is
     * built once instead of being duplicated in each controller.
     *
     * @return \Illuminate\Support\Collection<int, array<string, mixed>>
     */
    public function openForAssetType(string $assetType)
    {
        return AssetHandover::where('asset_type', $assetType)
            ->whereNull('returned_at')
            ->with('handedTo:id,name')
            ->get()
            ->mapWithKeys(function (AssetHandover $handover) {
                return [
                    $handover->asset_id => [
                        'id'             => $handover->id,
                        'asset_id'       => $handover->asset_id,
                        'handed_to'      => $handover->handed_to,
                        'handed_to_user' => $handover->handedTo ? [
                            'id'   => $handover->handedTo->id,
                            'name' => $handover->handedTo->name,
                        ] : null,
                        'condition_out' => $handover->condition_out,
                        'serial'        => $handover->serial,
                        'color'         => $handover->color,
                        'notes_out'     => $handover->notes_out,
                    ],
                ];
            });
    }

    /**
     * Handovers returned within the given number of days.
     */
    public function returnedWithin(int $days = 7): int
    {
        return AssetHandover::whereNotNull('returned_at')
            ->where('returned_at', '>=', now()->subDays($days))
            ->count();
    }

    /**
     * Summary payload for dashboards.
     */
    public function summary(): array
    {
        return [
            'outstanding' => $this->outstanding(),
            'returned_7d' => $this->returnedWithin(7),
            'total'       => AssetHandover::count(),
        ];
    }

    /**
     * Outstanding handovers grouped by asset type.
     *
     * @return array<int, array{asset_type:string, count:int}>
     */
    public function breakdownByType(): array
    {
        return AssetHandover::whereNull('returned_at')
            ->select('asset_type', DB::raw('COUNT(*) as cnt'))
            ->groupBy('asset_type')
            ->orderByDesc('cnt')
            ->pluck('cnt', 'asset_type')
            ->map(fn ($cnt, $type) => ['asset_type' => $type, 'count' => (int) $cnt])
            ->values()
            ->toArray();
    }

    /**
     * Longest-outstanding handovers (over N days), for follow-up lists.
     *
     * @return array<int, array{id:int, asset_type:string, handed_to:?string, days_out:int}>
     */
    public function longOutstanding(int $days = 14, int $limit = 10): array
    {
        try {
            return AssetHandover::with('handedTo:id,name')
                ->whereNull('returned_at')
                ->whereNotNull('created_at')
                ->where('created_at', '<=', now()->subDays($days))
                ->orderBy('created_at')
                ->limit($limit)
                ->get(['id', 'asset_type', 'handed_to', 'created_at'])
                ->map(function ($h) {
                    return [
                        'id'         => $h->id,
                        'asset_type' => $h->asset_type,
                        'handed_to'  => $h->handedTo?->name,
                        'days_out'   => (int) $h->created_at?->diffInDays(now()),
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('HandoverService::longOutstanding failed: ' . $e->getMessage());
            return [];
        }
    }
}
