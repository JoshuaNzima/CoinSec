<?php

namespace App\Http\Controllers\Admin\K9;

use App\Http\Controllers\Controller;
use App\Models\ClientEvent;
use App\Models\Guards\ClientSite;
use App\Models\K9\K9Deployment;
use App\Models\K9\K9Dog;
use App\Models\K9\K9Handler;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * The deployment log: which dog went where, with whom, and when.
 *
 * A deployment can target a client site or a client event, so the form offers
 * both and the index resolves whichever is set into a single `place` field -
 * the list should not make the reader work out which column to look at.
 */
class K9DeploymentController extends Controller
{
    public function index(): \Inertia\Response
    {
        $status = request('status');
        $search = request('search');

        $query = K9Deployment::query()
            ->with(['dog:id,name', 'handler:id,name', 'site:id,name', 'event:id,title']);

        if ($status) {
            $query->where('status', $status);
        }
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('location', 'like', "%{$search}%")
                    ->orWhereHas('site', fn ($sq) => $sq->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('event', fn ($eq) => $eq->where('title', 'like', "%{$search}%"))
                    ->orWhereHas('dog', fn ($dq) => $dq->where('name', 'like', "%{$search}%"));
            });
        }

        $deployments = (clone $query)
            ->orderByDesc('starts_at')
            ->paginate(15)
            ->through(fn (K9Deployment $deployment) => $this->toRow($deployment));

        $monthStart = now()->startOfMonth();
        $monthEnd = now()->copy()->endOfMonth();

        $summary = [
            'total' => K9Deployment::count(),
            'planned' => K9Deployment::where('status', 'planned')->count(),
            'active' => K9Deployment::where('status', 'active')->count(),
            'this_month' => K9Deployment::whereBetween('starts_at', [$monthStart, $monthEnd])->count(),
        ];

        return Inertia::render('K9/Deployments', [
            'deployments' => $deployments,
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
            'summary' => $summary,
            'dogs' => K9Dog::whereIn('status', ['active', 'on_patrol', 'rest'])
                ->orderBy('name')->get(['id', 'name']),
            'handlers' => K9Handler::where('status', 'active')->orderBy('name')->get(['id', 'name']),
            'sites' => ClientSite::orderBy('name')->get(['id', 'name']),
            'events' => ClientEvent::orderByDesc('event_date')->limit(100)->get(['id', 'title']),
            'statuses' => K9Deployment::STATUSES,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $deployment = K9Deployment::create($this->validateData($request) + ['created_by' => $request->user()?->id]);

        return redirect()
            ->route('admin.business-dev.k9.deployments')
            ->withSuccess('Deployment scheduled.');
    }

    public function update(Request $request, K9Deployment $deployment): \Illuminate\Http\RedirectResponse
    {
        $deployment->update($this->validateData($request));

        return redirect()
            ->route('admin.business-dev.k9.deployments')
            ->withSuccess('Deployment updated.');
    }

    public function destroy(K9Deployment $deployment): \Illuminate\Http\RedirectResponse
    {
        $deployment->delete();

        return redirect()
            ->route('admin.business-dev.k9.deployments')
            ->withSuccess('Deployment removed.');
    }

    /**
     * @return array<string, mixed>
     */
    private function toRow(K9Deployment $deployment): array
    {
        return [
            'id' => $deployment->id,
            'dog_id' => $deployment->k9_dog_id,
            'dog' => $deployment->dog?->name,
            'handler_id' => $deployment->k9_handler_id,
            'handler' => $deployment->handler?->name,
            'client_site_id' => $deployment->client_site_id,
            'client_event_id' => $deployment->client_event_id,
            'place' => $deployment->placeName(),
            'location' => $deployment->location,
            'starts_at' => optional($deployment->starts_at)->toDateTimeString(),
            'ends_at' => optional($deployment->ends_at)->toDateTimeString(),
            'status' => $deployment->status,
            'notes' => $deployment->notes,
        ];
    }

    /**
     * At least one of dog or handler must be set: a deployment with neither is
     * not a deployment, it is a calendar note, and it would show an empty row.
     *
     * @return array<string, mixed>
     */
    private function validateData(Request $request): array
    {
        return $request->validate([
            'k9_dog_id' => ['required_without:k9_handler_id', 'nullable', 'integer', 'exists:k9_dogs,id'],
            'k9_handler_id' => ['required_without:k9_dog_id', 'nullable', 'integer', 'exists:k9_handlers,id'],
            'client_site_id' => ['nullable', 'integer', 'exists:client_sites,id'],
            'client_event_id' => ['nullable', 'integer', 'exists:client_events,id'],
            'location' => ['nullable', 'string', 'max:255'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'status' => ['required', 'string', Rule::in(K9Deployment::STATUSES)],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
