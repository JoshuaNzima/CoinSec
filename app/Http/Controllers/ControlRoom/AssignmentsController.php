<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Services\KpiAggregationService;
use Carbon\Carbon;
use Inertia\Inertia;

class AssignmentsController extends Controller
{
	public function __construct(private readonly KpiAggregationService $kpis)
	{
	}

	public function index()
	{
		$requestedFilter = request()->query('filter');
		$filter = in_array($requestedFilter, ['assigned', 'unassigned'], true) ? $requestedFilter : null;
		$matchesCurrentAssignment = static fn ($query) => $query
			->where('is_active', true)
			->whereDate('start_date', '<=', today())
			->where(fn ($query) => $query->whereNull('end_date')->orWhereDate('end_date', '>=', today()));

		$query = Guard::with(['supervisor', 'zone', 'assignments.clientSite.client'])
			->where('status', 'active')
			->orderBy('name');

		if ($filter === 'unassigned') {
			$query->whereDoesntHave('assignments', $matchesCurrentAssignment);
		} elseif ($filter === 'assigned') {
			$query->whereHas('assignments', $matchesCurrentAssignment);
		}

		$totalGuards = Guard::where('status', 'active')->count();
		$assignedGuards = Guard::where('status', 'active')
			->whereHas('assignments', $matchesCurrentAssignment)
			->count();
		$guards = $query
			->paginate(20)
			->withQueryString()
			->through(function ($g) {
				$current = $g->currentAssignment();
				return [
					'id' => $g->id,
					'name' => $g->name,
					'employee_id' => $g->employee_id,
					'status' => $g->status,
					'supervisor' => $g->supervisor ? ['id' => $g->supervisor->id, 'name' => $g->supervisor->name] : null,
					'zone' => $g->zone ? ['id' => $g->zone->id, 'name' => $g->zone->name] : null,
					'current_assignment' => $current ? [
						'id' => $current->id,
						'client_name' => optional(optional($current)->clientSite)->client->name ?? null,
						'site_name' => optional($current->clientSite)->name ?? null,
					] : null,
				];
			});

		return Inertia::render('ControlRoom/Assignments/Index', [
			'guards' => $guards,
			'filters' => ['filter' => $filter],
			'stats' => [
				'total' => $totalGuards,
				'assigned' => $assignedGuards,
				'unassigned' => $totalGuards - $assignedGuards,
				'on_duty' => $this->kpis->guardsOnDutyCount(Carbon::today()),
			],
		]);
	}
}
