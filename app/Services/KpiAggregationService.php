<?php

namespace App\Services;

use App\Models\ClientPayment;
use App\Models\Expense;
use App\Models\Guards\Attendance;
use App\Models\Guards\Client;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\IncentiveEntry;
use App\Models\IncentiveRule;
use App\Models\IncentiveType;
use App\Models\User;
use App\Models\VehicleDispatch;
use Carbon\Carbon;

class KpiAggregationService
{
    public function __construct(private readonly FinanceMetricsService $financeMetrics)
    {
    }

    public function paymentsSummary(): array
    {
        $totalClients = (int) Client::count();
        $totalDue = (float) ClientPayment::sum('amount_due');
        $totalPaid = (float) ClientPayment::sum('amount_paid');

        return [
            'total_clients' => $totalClients,
            'total_due' => $totalDue,
            'total_paid' => $totalPaid,
            'total_covered' => 0,
            'outstanding_value' => (float) ClientPayment::where('amount_due', '>', 0)->sum('amount_due'),
            'clients_with_outstanding' => (int) ClientPayment::where('amount_due', '>', 0)->distinct('client_id')->count('client_id'),
            'collection_rate' => $totalDue > 0 ? round(($totalPaid / $totalDue) * 100, 1) : 100,
        ];
    }

    public function attendanceTrend(): array
    {
        $days = [];

        for ($i = 6; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);
            $days[] = [
                'date' => $date->format('M d'),
                'attendance' => $this->attendanceCount($date),
                'coverage' => $this->overallCoverage($date),
            ];
        }

        return $days;
    }

    public function activeGuardCount(): int
    {
        return (int) Guard::where('status', 'active')->count();
    }

    public function activeSiteCount(): int
    {
        // "Active" sites only: this used to count every site, inactive ones included.
        return (int) ClientSite::where('status', 'active')->count();
    }

    /** Distinct guards who were at work on the date (present or late), with or without a check-in time. */
    public function attendanceCount(Carbon $date): int
    {
        return (int) Attendance::whereDate('date', $date)
            ->attended()
            ->distinct('guard_id')
            ->count('guard_id');
    }

    public function guardsOnDutyCount(Carbon $date): int
    {
        return (int) Attendance::whereDate('date', $date)
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->count();
    }

    public function overallCoverage(Carbon $date): float
    {
        // What the active sites need. This was summed from zones, which is 0 for any
        // site not placed in a zone, so coverage read 0% however many guards attended.
        $required = (int) ClientSite::where('status', 'active')->sum('required_guards');
        $deployed = $this->attendanceCount($date);

        if ($required <= 0) {
            return 0.0;
        }

        return round(($deployed / $required) * 100, 1);
    }

    public function adminOperationsKpis(array $stats): array
    {
        return [
            'operations' => [
                'shift_coverage_pct' => $stats['attendance_rate'] ?? 0,
                'guards_on_duty' => $stats['on_duty_today'] ?? 0,
            ],
        ];
    }

    public function adminHrKpis(): array
    {
        return [
            'hr_users' => [
                'total_users' => User::count(),
                'active_users' => (int) User::where('status', 'active')->count(),
                'inactive_users' => (int) User::where('status', 'inactive')->count(),
                'new_hires_this_month' => (int) User::whereYear('created_at', now()->year)
                    ->whereMonth('created_at', now()->month)
                    ->count(),
            ],
            'hr_guards' => [
                'total_guards' => Guard::count(),
                'active_guards' => Guard::where('status', 'active')->count(),
                'inactive_guards' => Guard::where('status', 'inactive')->count(),
                'suspended_guards' => Guard::where('status', 'suspended')->count(),
                'new_guards_this_month' => (int) Guard::whereYear('created_at', now()->year)
                    ->whereMonth('created_at', now()->month)
                    ->count(),
            ],
        ];
    }

    public function adminFinanceKpis(float $recognizedRevenueYtd): array
    {
        $invoices = $this->financeMetrics->invoicesSummary();

        return [
            'finance' => [
                'unpaid_invoices_count' => $invoices['unpaid_count'],
                'unpaid_invoices_value' => $invoices['unpaid'],
                'requisitions_mtd_total' => (float) Expense::whereYear('expense_date', now()->year)
                    ->whereMonth('expense_date', now()->month)
                    ->approved()
                    ->sum('amount'),
                'collection_rate' => $invoices['total'] > 0
                    ? round(($invoices['paid'] / $invoices['total']) * 100, 1)
                    : 0,
                'recognized_revenue_ytd' => round($recognizedRevenueYtd, 2),
            ],
        ];
    }

    public function adminControlRoomKpis(int $guardsOnDuty, int $todayScansCount, Carbon $today): array
    {
        return [
            'guards_on_duty' => $guardsOnDuty,
            'active_incidents' => 0,
            'resolved_incidents' => 0,
            'cameras_online' => 0,
            'cameras_offline' => 0,
            'dispatches_today' => (int) VehicleDispatch::whereDate('dispatched_at', $today)->count(),
            'avg_response_time_min' => 0,
            'today_scans' => $todayScansCount,
        ];
    }

    public function adminAssetsKpis(): array
    {
        return [
            'assets_active' => 0,
            'assets_depreciated' => 0,
            'assets_maintenance' => 0,
            'assets_total_value' => 0,
            'asset_requests_pending' => 0,
            'assets_vehicles' => 0,
            'assets_equipment' => 0,
            'assets_tech' => 0,
            'maintenance_scheduled' => 0,
            'maintenance_overdue' => 0,
            'maintenance_completed' => 0,
        ];
    }

    public function adminIncentiveKpis(): array
    {
        return [
            'incentive_system' => [
                'total_types' => IncentiveType::where('is_active', true)->count(),
                'total_rules' => IncentiveRule::where('is_active', true)->count(),
                'pending_entries' => IncentiveEntry::where('status', 'pending')->count(),
                'approved_entries' => IncentiveEntry::where('status', 'approved')->count(),
                'paid_entries' => IncentiveEntry::where('status', 'paid')->count(),
                'pending_amount' => (float) IncentiveEntry::whereIn('status', ['pending', 'approved'])->sum('final_amount') ?? 0,
                'paid_amount_mtd' => (float) IncentiveEntry::where('status', 'paid')
                    ->whereMonth('paid_at', now()->month)
                    ->sum('final_amount') ?? 0,
            ],
        ];
    }

    public function adminAnalyticsKpis(array $stats): array
    {
        return [
            'critical_alerts_today' => 0,
            'overall_incident_trend' => 'stable',
            'financial_health' => 'neutral',
            'employee_utilization_pct' => ($stats['active_guards'] ?? 0) > 0
                ? round((($stats['on_duty_today'] ?? 0) / max(1, $stats['active_guards'])) * 100, 1)
                : 0,
            'resource_utilization' => 0,
            'security_status_open_incidents' => 0,
            'total_logins_today' => 0,
        ];
    }

    
    public function adminDashboardKpis(
        array $stats,
        array $paymentMetrics,
        float $recognizedRevenueYtd,
        int $todayScansCount,
        Carbon $today,
    ): array {
        return [
            'hr_users' => $this->adminHrKpis()['hr_users'],
            'hr_guards' => $this->adminHrKpis()['hr_guards'],
            'finance' => $this->adminFinanceKpis($recognizedRevenueYtd)['finance'],
            'operations' => $this->adminOperationsKpis($stats)['operations'],
            'control_room' => $this->adminControlRoomKpis($stats['on_duty_today'] ?? 0, $todayScansCount, $today),
        ];
    }
}