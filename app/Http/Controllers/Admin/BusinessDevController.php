<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientEvent;
use App\Models\Contract;
use App\Models\Guards\ClientSite;
use Inertia\Inertia;

class BusinessDevController extends Controller
{
    /**
     * The dashboard: KPIs, the event book and the create/edit option lists.
     */
    public function index(): \Inertia\Response
    {
        $events = ClientEvent::with('client')
            ->orderByDesc('event_date')
            ->orderByDesc('created_at')
            ->paginate(10);

        $clients = Client::orderBy('name')->get(['id', 'name']);

        // `auth` is deliberately not sent from here. The shared Inertia prop
        // from HandleInertiaRequests carries the full user - id, email, roles,
        // permissions - and is the shape `PageProps` declares. The page-local
        // copy this controller used to send shadowed it with a partial user
        // that had no id and no email.
        return Inertia::render('Admin/BusinessDev/Dashboard', [
            'summary' => $this->summary(),
            'events' => $events,
            'clients' => $clients,
            // The option lists come from the model's own constants, which is
            // what BusinessDevEventController@validateData validates against,
            // so the create/edit form cannot offer a value the server rejects.
            'categories' => ClientEvent::CATEGORIES,
            'statuses' => ClientEvent::STATUSES,
            'billingTypes' => ClientEvent::BILLING_TYPES,
        ]);
    }

    /**
     * The operations view: the same KPI block plus a site lookup.
     *
     * This action used to be a forty-line closure inside `routes/modules/
     * admin.php`, holding a second copy of every query below. Two copies of a
     * KPI definition is how a dashboard and an ops screen come to disagree, so
     * the queries live here once and both actions read them.
     */
    public function ops(): \Inertia\Response
    {
        return Inertia::render('Admin/BusinessDevOps', [
            'summary' => $this->summary(),
        ]);
    }

    /**
     * The ten figures the dashboard and the ops view share.
     *
     * The per-status breakdown that used to be built here has been dropped: no
     * page ever read it, and it cost four COUNT queries on every load. The
     * events list already shows each row's status.
     *
     * @return array<string, int|float>
     */
    private function summary(): array
    {
        $today = now();
        $monthRange = [$today->copy()->startOfMonth()->toDateString(), $today->copy()->endOfMonth()->toDateString()];

        return [
            'upcoming_events' => (int) ClientEvent::whereDate('event_date', '>=', $today->toDateString())
                ->whereIn('status', ['planned', 'confirmed'])
                ->count(),
            'month_event_revenue' => (float) ClientEvent::whereBetween('event_date', $monthRange)
                ->whereIn('status', ['planned', 'confirmed', 'completed'])
                ->sum('expected_amount'),
            'k9_events_month' => (int) ClientEvent::whereBetween('event_date', $monthRange)
                ->where('category', 'k9')
                ->count(),
            'k9_units_month' => (int) ClientEvent::whereBetween('event_date', $monthRange)
                ->sum('k9_units'),
            'active_clients_with_events' => (int) ClientEvent::distinct('client_id')->count('client_id'),
            'total_clients' => (int) Client::count(),
            'active_sites' => (int) ClientSite::where('status', 'active')->count(),
            'contracts_active' => (int) Contract::where('status', 'active')->count(),
            'contracts_draft' => (int) Contract::where('status', 'draft')->count(),
            'contracts_expired' => (int) Contract::where('status', 'expired')->count(),
        ];
    }
}
