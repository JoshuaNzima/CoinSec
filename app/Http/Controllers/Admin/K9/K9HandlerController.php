<?php

namespace App\Http\Controllers\Admin\K9;

use App\Http\Controllers\Controller;
use App\Models\K9\K9Dog;
use App\Models\K9\K9Handler;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * The K9 handler roster.
 *
 * `dogs_count` travels with each row so the list can show at once who is
 * working a dog and who is free - that is the question the roster exists to
 * answer, and it is cheaper as a `withCount` than as a query per row.
 */
class K9HandlerController extends Controller
{
    public function index(): \Inertia\Response
    {
        $status = request('status');
        $search = request('search');

        $query = K9Handler::query()->withCount('dogs');

        if ($status) {
            $query->where('status', $status);
        }
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $handlers = (clone $query)
            ->orderBy('name')
            ->paginate(15)
            ->through(fn (K9Handler $handler) => $this->toRow($handler));

        $summary = [
            'total' => K9Handler::count(),
            'active' => K9Handler::where('status', 'active')->count(),
            'on_leave' => K9Handler::where('status', 'on_leave')->count(),
            'inactive' => K9Handler::where('status', 'inactive')->count(),
        ];

        return Inertia::render('K9/Handlers', [
            'handlers' => $handlers,
            'filters' => [
                'status' => $status,
                'search' => $search,
            ],
            'summary' => $summary,
            'statuses' => K9Handler::STATUSES,
            'ranks' => K9Handler::RANKS,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $handler = K9Handler::create($this->validateData($request) + ['created_by' => $request->user()?->id]);

        return redirect()
            ->route('admin.business-dev.k9.handlers')
            ->withSuccess("{$handler->name} added to the unit.");
    }

    public function update(Request $request, K9Handler $handler): \Illuminate\Http\RedirectResponse
    {
        $handler->update($this->validateData($request));

        return redirect()
            ->route('admin.business-dev.k9.handlers')
            ->withSuccess("{$handler->name} updated.");
    }

    public function destroy(K9Handler $handler): \Illuminate\Http\RedirectResponse
    {
        $name = $handler->name;

        // A handler with dogs attached cannot simply vanish - the dogs would be
        // silently unassigned. The FK is `nullOnDelete`, so the unassignment
        // happens, but the handler is told first.
        if ($handler->dogs()->exists()) {
            return redirect()
                ->route('admin.business-dev.k9.handlers')
                ->withErrors(['handler' => "{$name} still has dogs assigned. Reassign them first."]);
        }

        $handler->delete();

        return redirect()
            ->route('admin.business-dev.k9.handlers')
            ->withSuccess("{$name} removed from the unit.");
    }

    /**
     * @return array<string, mixed>
     */
    private function toRow(K9Handler $handler): array
    {
        return [
            'id' => $handler->id,
            'name' => $handler->name,
            'phone' => $handler->phone,
            'email' => $handler->email,
            'rank' => $handler->rank,
            'status' => $handler->status,
            'joined_at' => optional($handler->joined_at)->toDateString(),
            'notes' => $handler->notes,
            'dogs_count' => $handler->dogs_count ?? $handler->dogs()->count(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validateData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:100'],
            'email' => ['nullable', 'email', 'max:255'],
            'rank' => ['nullable', 'string', Rule::in(K9Handler::RANKS)],
            'status' => ['required', 'string', Rule::in(K9Handler::STATUSES)],
            'joined_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
