<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ClientContract;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContractArchiveController extends Controller
{
    /**
     * Admin archive of all signed/decided client contracts.
     */
    public function index(Request $request): \Inertia\Response
    {
        $query = ClientContract::with('client:id,name')
            ->where(function ($q) {
                $q->whereNotNull('decision')
                    ->orWhereIn('status', ['signed', 'hard_copy']);
            });

        // Search by client name or contract title
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhereHas('client', function ($cq) use ($search) {
                        $cq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $contracts = $query->orderByDesc('updated_at')
            ->paginate(15)
            ->withQueryString()
            ->through(function (ClientContract $contract) {
                return [
                    'id' => $contract->id,
                    'title' => $contract->title,
                    'status' => $contract->status,
                    'decision' => $contract->decision,
                    'signed_via' => $contract->signed_via,
                    'signed_by_name' => $contract->signed_by_name,
                    'signed_at' => $contract->signed_at?->toISOString(),
                    'hard_copy_confirmed_at' => $contract->hard_copy_confirmed_at?->toISOString(),
                    'expires_at' => $contract->expires_at?->toISOString(),
                    'has_signed_pdf' => (bool) $contract->signed_pdf_path,
                    'has_contract_file' => (bool) $contract->contract_file_path,
                    'client_name' => $contract->client?->name ?? '—',
                    'client_id' => $contract->client_id,
                ];
            });

        return Inertia::render('Admin/Contracts/Archive', [
            'contracts' => $contracts,
            'filters' => [
                'search' => $request->query('search', ''),
                'status' => $request->query('status', ''),
            ],
        ]);
    }
}
