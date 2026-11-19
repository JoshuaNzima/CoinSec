<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Models\Requisition;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class RequisitionReadOnlyController extends Controller
{
    private const FINANCE_ROLES = [
        'finance_officer',
        'accountant',
        'finance',
        'accounting',
        'finance_manager',
    ];

    public function index(Request $request): Response|RedirectResponse
    {
        abort_unless($request->user()->hasAnyRole([...self::FINANCE_ROLES, 'super_admin']), 403);

        $mode = $request->query('mode', 'all');
        abort_unless(in_array($mode, ['all', 'mine'], true), 422);
        if ($mode === 'mine') {
            return redirect()->route('requisitions.index', $request->except('mode') + ['mode' => 'mine']);
        }

        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'max:40'],
            'archived' => ['nullable', 'in:yes,no'],
        ]);

        $requisitions = Requisition::query()
            ->select([
                'id',
                'budget_id',
                'requested_by',
                'approved_by',
                'disbursed_by',
                'title',
                'category',
                'description',
                'amount',
                'status',
                'needed_by',
                'batch_id',
                'created_at',
                'updated_at',
                'archived_at',
            ])
            ->with([
                'requestedBy:id,name',
                'approvedBy:id,name',
                'disbursedBy:id,name',
                'budget:id,name',
                'items:id,requisition_id,description,quantity,unit_price,amount,status',
                'batch:id,status',
            ])
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['archived'] ?? null, function ($query, $archived) {
                $archived === 'yes'
                    ? $query->whereNotNull('archived_at')
                    : $query->whereNull('archived_at');
            })
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($query) use ($search) {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('description', 'like', "%{$search}%")
                        ->orWhereHas('requestedBy', fn ($users) => $users->where('name', 'like', "%{$search}%"));
                });
            })
            ->orderByDesc('created_at')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Finance/Requisitions/Index', [
            'requisitions' => $requisitions,
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
                'archived' => $filters['archived'] ?? '',
            ],
        ]);
    }
}
