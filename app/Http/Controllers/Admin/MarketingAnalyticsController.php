<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use App\Models\MarketingCampaign;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MarketingAnalyticsController extends Controller
{
    public function index(): \Inertia\Response
    {
        $campaignsByStatus = MarketingCampaign::select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->orderBy('status')
            ->get();

        $leadsBySource = Lead::select('source', DB::raw('COUNT(*) as count'))
            ->groupBy('source')
            ->orderByDesc('count')
            ->get();

        $conversions = Lead::where('status', Lead::STATUS_CONVERTED)->count();
        $totalLeads = Lead::count();
        $conversionRate = $totalLeads > 0 ? round(($conversions / $totalLeads) * 100, 1) : 0;

        // Lead funnel breakdown - one row per stage the pipeline understands, so
        // a stage added to the model shows up here and in the board for free.
        $leadFunnel = collect(Lead::STATUSES)
            ->mapWithKeys(fn (string $status) => [
                $status => Lead::where('status', $status)->count(),
            ])
            ->all();

        // Leads by source, with the conversion rate each source actually earns.
        $leadSourceConversion = Lead::select(
            'source',
            DB::raw('COUNT(*) as total'),
            DB::raw("SUM(CASE WHEN status = '" . Lead::STATUS_CONVERTED . "' THEN 1 ELSE 0 END) as converted")
        )
            ->groupBy('source')
            ->get()
            ->map(function ($row) {
                $total = (int) $row->total;
                $converted = (int) $row->converted;

                return [
                    'source' => $row->source ?: 'Unknown',
                    'total' => $total,
                    'converted' => $converted,
                    'conversion_rate' => $total > 0 ? round(($converted / $total) * 100, 1) : 0,
                ];
            })
            ->sortByDesc('total')
            ->values();

        // Spend by month. Campaigns with no start date have no month to land in,
        // so they are excluded rather than bucketed as a null row.
        $budgetByMonth = MarketingCampaign::query()
            ->whereNotNull('start_date')
            ->selectRaw($this->yearMonthExpression() . ' as ym, SUM(budget) as total')
            ->groupBy('ym')
            ->orderBy('ym')
            ->get();

        return Inertia::render('Admin/MarketingAnalytics', [
            'campaignsByStatus' => $campaignsByStatus,
            'leadsBySource' => $leadsBySource,
            'conversions' => $conversions,
            'totalLeads' => $totalLeads,
            'conversionRate' => $conversionRate,
            'leadFunnel' => $leadFunnel,
            'leadSourceConversion' => $leadSourceConversion,
            'budgetByMonth' => $budgetByMonth,
            'stages' => Lead::STATUSES,
        ]);
    }

    /**
     * A `YYYY-MM` expression for a date column, in the dialect the connection
     * actually speaks.
     *
     * `DATE_FORMAT()` is MySQL-only and raises "no such function" on SQLite,
     * which is the configured driver, so the expression is chosen per driver
     * rather than hardcoded.
     */
    private function yearMonthExpression(string $column = 'start_date'): string
    {
        return DB::connection()->getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', {$column})"
            : "DATE_FORMAT({$column}, '%Y-%m')";
    }
}
