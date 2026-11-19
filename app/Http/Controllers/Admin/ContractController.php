<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Contract;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContractController extends Controller
{
    /**
     * The contract lifecycle, in the order a contract moves through it. Single
     * source of truth for the filter options, the form select and the status
     * badge, so the three cannot drift.
     */
    public const STATUSES = ['draft', 'active', 'expired', 'terminated'];

    public function index(): \Inertia\Response
    {
        $status = request('status');
        $search = request('search');

        $query = Contract::with('client');

        if ($status) $query->where('status', $status);
        if ($search) $query->where(function($q) use ($search) {
            $q->where('title', 'like', "%{$search}%")
              ->orWhereHas('client', function($cq) use ($search){
                  $cq->where('name', 'like', "%{$search}%");
              });
        });

        $contracts = $query->orderByDesc('created_at')->paginate(15)->through(function($c){
            return [
                'id' => $c->id,
                'client_id' => $c->client_id,
                'client_name' => $c->client?->name,
                'title' => $c->title,
                'value' => $c->value,
                'status' => $c->status,
                'start_date' => optional($c->start_date)->toDateString(),
                'end_date' => optional($c->end_date)->toDateString(),
                'renewal_date' => optional($c->renewal_date)->toDateString(),
                // The edit dialog pre-fills from the row it was opened on, so
                // every editable field has to travel with the row - omitting
                // these three is what made a saved contract lose them on edit.
                'contact_person' => $c->contact_person,
                'contact_email' => $c->contact_email,
                'terms' => $c->terms,
            ];
        });

        $summary = [
            'total' => Contract::count(),
            'active' => Contract::where('status', 'active')->count(),
            'expired' => Contract::where('status', 'expired')->count(),
            'draft' => Contract::where('status', 'draft')->count(),
        ];

        $clients = Client::orderBy('name')->get(['id','name']);

        return Inertia::render('Admin/BusinessDevContracts', [
            'contracts' => $contracts,
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
            'summary' => $summary,
            'clients' => $clients,
            'statuses' => self::STATUSES,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validateData($request);
        $contract = Contract::create($data);

        return redirect()
            ->route('admin.business-dev.contracts.index')
            ->withSuccess("Contract \"{$contract->title}\" created.");
    }

    public function update(Request $request, Contract $contract): RedirectResponse
    {
        $data = $this->validateData($request);
        $contract->update($data);

        return redirect()
            ->route('admin.business-dev.contracts.index')
            ->withSuccess("Contract \"{$contract->title}\" updated.");
    }

    public function destroy(Contract $contract): RedirectResponse
    {
        $title = $contract->title;
        $contract->delete();

        return redirect()
            ->route('admin.business-dev.contracts.index')
            ->withSuccess("Contract \"{$title}\" deleted.");
    }

    public function showJson(Contract $contract): JsonResponse
    {
        return response()->json($contract->load('client:id,name'));
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'client_id' => ['required','integer','exists:clients,id'],
            'title' => ['required','string','max:255'],
            'start_date' => ['nullable','date'],
            'end_date' => ['nullable','date','after_or_equal:start_date'],
            'value' => ['nullable','numeric','min:0'],
            'status' => ['required','string','max:50'],
            'renewal_date' => ['nullable','date'],
            'contact_person' => ['nullable','string','max:255'],
            'contact_email' => ['nullable','email','max:255'],
            'terms' => ['nullable','string'],
        ]);
    }
}
