<?php

namespace App\Services;

use App\Models\Vehicle;
use App\Models\VehicleDispatch;
use App\Models\VehicleFuelLog;
use App\Models\VehicleMaintenanceLog;
use App\Models\VehicleUtilizationLog;
use Illuminate\Support\Facades\DB;

/**
 * Central service for vehicle fleet management.
 *
 * Encapsulates fleet status, dispatch, fuel, maintenance and utilisation
 * aggregation so the Control Room and Super Admin dashboards share one
 * implementation instead of duplicating query logic.
 */
class FleetService
{
    /**
     * Fleet counts grouped by status.
     */
    public function statusSummary(): array
    {
        $summary = Vehicle::select('status', DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->pluck('cnt', 'status')
            ->toArray();

        return [
            'active'      => (int) ($summary['active'] ?? 0),
            'maintenance' => (int) ($summary['maintenance'] ?? 0),
            'retired'     => (int) ($summary['retired'] ?? 0),
            'total'       => (int) array_sum($summary),
        ];
    }

    /**
     * Active dispatches (vehicle not yet returned).
     */
    public function activeDispatches(): int
    {
        return VehicleDispatch::where('status', 'dispatched')
            ->whereNull('returned_at')
            ->count();
    }

    /**
     * Vehicles currently in maintenance (for availability reporting).
     */
    public function inMaintenance(): int
    {
        return Vehicle::where('status', 'maintenance')->count();
    }

    /**
     * Fuel spend within the current month.
     */
    public function fuelSpendThisMonth(): float
    {
        return (float) VehicleFuelLog::whereBetween('date', [
            now()->startOfMonth()->toDateString(),
            now()->endOfMonth()->toDateString(),
        ])->sum('cost');
    }

    /**
     * Maintenance cost within the current month.
     */
    public function maintenanceSpendThisMonth(): float
    {
        return (float) VehicleMaintenanceLog::whereBetween('date', [
            now()->startOfMonth()->toDateString(),
            now()->endOfMonth()->toDateString(),
        ])->sum('cost');
    }

    /**
     * Lightweight fleet summary for dashboards.
     */
    public function summary(): array
    {
        return [
            'status'                  => $this->statusSummary(),
            'active_dispatches'       => $this->activeDispatches(),
            'in_maintenance'          => $this->inMaintenance(),
            'fuel_spend_month'        => $this->fuelSpendThisMonth(),
            'maintenance_spend_month' => $this->maintenanceSpendThisMonth(),
        ];
    }

    /**
     * Total utilisation hours for a given vehicle within a date range.
     */
    public function utilisationHours(int $vehicleId, ?string $start = null, ?string $end = null): float
    {
        return (float) VehicleUtilizationLog::where('vehicle_id', $vehicleId)
            ->when($start, fn ($q) => $q->where('date', '>=', $start))
            ->when($end, fn ($q) => $q->where('date', '<=', $end))
            ->sum('hours');
    }

    /**
     * Dispatch history for a vehicle.
     *
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function dispatchHistory(int $vehicleId, int $limit = 20)
    {
        return VehicleDispatch::with(['driver:id,name', 'originSite:id,name', 'destinationSite:id,name'])
            ->where('vehicle_id', $vehicleId)
            ->orderByDesc('dispatched_at')
            ->limit($limit)
            ->get();
    }

    /**
     * Recent maintenance logs for a vehicle.
     *
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function maintenanceHistory(int $vehicleId, int $limit = 10)
    {
        return VehicleMaintenanceLog::where('vehicle_id', $vehicleId)
            ->orderByDesc('date')
            ->limit($limit)
            ->get();
    }
}
