<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientPayment;
use App\Models\Guards\ClientSite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ClientDashboardController extends Controller
{
    /**
     * Full analytics dashboard for admin clients module.
     * Replaces the redirect-only Clients/Dashboard.tsx with real KPIs.
     */
    public function index(): \Inertia\Response
    {
        $this->authorize('viewAny', Client::class);

        $currentYear = now()->year;
        $currentMonth = now()->month;

        // ── Top-Level KPIs ────────────────────────────────────────────
        $totalClients = Client::count();
        $activeClients = Client::where('status', 'active')->count();
        $inactiveClients = Client::where('status', 'inactive')->count();
        $totalSites = ClientSite::count();
        $activeSites = ClientSite::where('status', 'active')->count();

        // New clients this month
        $newClientsThisMonth = Client::whereMonth('created_at', $currentMonth)
            ->whereYear('created_at', $currentYear)
            ->count();

        // ── Revenue Metrics ───────────────────────────────────────────
        // MRR: sum of monthly_rate for active clients
        $mrr = (float) Client::where('status', 'active')
            ->get()
            ->sum(fn($c) => $c->getMonthlyDueAmount());

        // Outstanding receivables: sum across all clients for current year
        $allActiveClients = Client::where('status', 'active')->get();
        $totalOutstanding = 0.0;
        $totalPaid = 0.0;
        $totalDueAll = 0.0;
        $overdueCount = 0;

        foreach ($allActiveClients as $client) {
            $summary = $client->getPaymentSummary($currentYear);
            $totalDueAll += $summary['total_due'];
            $totalPaid += $summary['total_paid'];
            $totalOutstanding += $summary['outstanding_amount'];
            if ($summary['is_overdue']) {
                $overdueCount++;
            }
        }

        // ── Revenue Trend (last 12 months) ────────────────────────────
        $revenueTrend = [];
        for ($i = 11; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $year = (int) $date->year;
            $month = (int) $date->month;

            $monthlyPaid = ClientPayment::where('year', $year)
                ->where('month', $month)
                ->sum('amount_paid');

            $monthlyPrepaid = ClientPayment::where('year', $year)
                ->where('month', $month)
                ->sum('prepaid_amount');

            $monthlyDue = ClientPayment::where('year', $year)
                ->where('month', $month)
                ->sum('amount_due');

            $revenueTrend[] = [
                'month' => $date->format('M Y'),
                'year' => $year,
                'month_num' => $month,
                'paid' => round((float) $monthlyPaid + (float) $monthlyPrepaid, 2),
                'due' => round((float) $monthlyDue, 2),
            ];
        }

        // ── Client Growth (last 12 months) ────────────────────────────
        $clientGrowth = [];
        for ($i = 11; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $year = (int) $date->year;
            $month = (int) $date->month;

            $count = Client::whereMonth('created_at', $month)
                ->whereYear('created_at', $year)
                ->count();

            $clientGrowth[] = [
                'month' => $date->format('M Y'),
                'count' => $count,
            ];
        }

        // ── Payment Status Distribution ───────────────────────────────
        $paidCount = 0;
        $partialCount = 0;
        $unpaidCount = 0;

        foreach ($allActiveClients as $client) {
            $summary = $client->getPaymentSummary($currentYear);
            if ($summary['outstanding_amount'] <= 0 && $summary['total_due'] > 0) {
                $paidCount++;
            } elseif ($summary['outstanding_amount'] > 0 && $summary['outstanding_amount'] < $summary['total_due']) {
                $partialCount++;
            } elseif ($summary['outstanding_amount'] >= $summary['total_due'] && $summary['total_due'] > 0) {
                $unpaidCount++;
            } else {
                $paidCount++; // No billable amount yet
            }
        }

        $paymentDistribution = [
            ['name' => 'Paid', 'value' => $paidCount, 'color' => '#10b981'],
            ['name' => 'Partial', 'value' => $partialCount, 'color' => '#f59e0b'],
            ['name' => 'Unpaid', 'value' => $unpaidCount, 'color' => '#ef4444'],
        ];

        // ── Zone Distribution ─────────────────────────────────────────
        $zoneDistribution = DB::table('client_sites')
            ->join('zones', 'client_sites.zone_id', '=', 'zones.id')
            ->select('zones.name as zone', DB::raw('COUNT(*) as count'))
            ->where('client_sites.status', 'active')
            ->groupBy('zones.id', 'zones.name')
            ->orderByDesc('count')
            ->limit(10)
            ->get()
            ->map(fn($row) => [
                'zone' => $row->zone,
                'count' => (int) $row->count,
            ]);

        // ── Top Clients by Revenue ────────────────────────────────────
        $topClientsByRevenue = Client::where('status', 'active')
            ->get()
            ->map(fn($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'monthly_rate' => $c->getMonthlyDueAmount(),
                'outstanding' => $c->getPaymentSummary($currentYear)['outstanding_amount'],
            ])
            ->sortByDesc('monthly_rate')
            ->take(10)
            ->values();

        // ── Overdue Clients ───────────────────────────────────────────
        $overdueClients = Client::where('status', 'active')
            ->get()
            ->filter(fn($c) => $c->getPaymentSummary($currentYear)['is_overdue'])
            ->map(fn($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'contact_person' => $c->contact_person,
                'phone' => $c->phone,
                'outstanding_amount' => $c->getPaymentSummary($currentYear)['outstanding_amount'],
                'outstanding_months' => $c->getPaymentSummary($currentYear)['outstanding_months'],
            ])
            ->sortByDesc('outstanding_amount')
            ->take(10)
            ->values();

        // ── Clients with Incomplete Billing ───────────────────────────
        $incompleteBilling = Client::where('status', 'active')
            ->where(function ($q) {
                $q->whereNull('contract_start_date')
                  ->orWhereNull('contract_end_date')
                  ->orWhereNull('billing_start_date')
                  ->orWhere('monthly_rate', '<=', 0);
            })
            ->get()
            ->map(fn($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'missing' => array_filter([
                    !$c->contract_start_date ? 'Contract Start' : null,
                    !$c->contract_end_date ? 'Contract End' : null,
                    !$c->billing_start_date ? 'Billing Start' : null,
                    $c->getMonthlyDueAmount() <= 0 ? 'Monthly Rate' : null,
                ]),
            ])
            ->take(10)
            ->values();

        // ── Recent Payment Activity ───────────────────────────────────
        $recentPayments = ClientPayment::with('client:id,name')
            ->where('paid', true)
            ->orderByDesc('updated_at')
            ->limit(15)
            ->get()
            ->map(fn($p) => [
                'id' => $p->id,
                'client_name' => $p->client?->name ?? 'Unknown',
                'amount_paid' => round((float) ($p->amount_paid + $p->prepaid_amount), 2),
                'month' => $p->month,
                'year' => $p->year,
                'paid_at' => $p->updated_at?->toISOString(),
            ]);

        // ── Client Status Distribution for overview chart ─────────────
        $statusDistribution = [
            ['name' => 'Active', 'value' => $activeClients, 'color' => '#10b981'],
            ['name' => 'Inactive', 'value' => $inactiveClients, 'color' => '#6b7280'],
        ];

        // ── Sites by Type ─────────────────────────────────────────────
        $sitesByType = DB::table('client_sites')
            ->select('site_type', DB::raw('COUNT(*) as count'))
            ->whereNotNull('site_type')
            ->groupBy('site_type')
            ->orderByDesc('count')
            ->get()
            ->map(fn($r) => ['type' => $r->site_type ?: 'unspecified', 'count' => (int) $r->count]);

        return Inertia::render('Admin/Clients/Dashboard', [
            'kpis' => [
                'total_clients' => $totalClients,
                'active_clients' => $activeClients,
                'inactive_clients' => $inactiveClients,
                'total_sites' => $totalSites,
                'active_sites' => $activeSites,
                'new_clients_this_month' => $newClientsThisMonth,
                'mrr' => round($mrr, 2),
                'total_outstanding' => round($totalOutstanding, 2),
                'total_paid' => round($totalPaid, 2),
                'total_due' => round($totalDueAll, 2),
                'overdue_count' => $overdueCount,
            ],
            'revenueTrend' => $revenueTrend,
            'clientGrowth' => $clientGrowth,
            'paymentDistribution' => $paymentDistribution,
            'statusDistribution' => $statusDistribution,
            'zoneDistribution' => $zoneDistribution,
            'sitesByType' => $sitesByType,
            'topClientsByRevenue' => $topClientsByRevenue,
            'overdueClients' => $overdueClients,
            'incompleteBilling' => $incompleteBilling,
            'recentPayments' => $recentPayments,
        ]);
    }
}
