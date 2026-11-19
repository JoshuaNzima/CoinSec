<?php

namespace App\Http\Controllers\Admin\K9;

use App\Http\Controllers\Controller;
use App\Models\K9\K9Certification;
use App\Models\K9\K9Dog;
use App\Models\K9\K9Handler;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * The K9 dog roster.
 *
 * The index loads each dog's certifications inline, because a roster of this
 * size is small and the expiry badge has to render on the row - fetching them
 * per dog would be a request per row.
 */
class K9DogController extends Controller
{
    public function index(): \Inertia\Response
    {
        $status = request('status');
        $handlerId = request('handler_id');
        $search = request('search');

        $query = K9Dog::query()->with(['handler:id,name', 'certifications']);

        if ($status) {
            $query->where('status', $status);
        }
        // `unassigned` is a filter the roster offers alongside the handlers,
        // because "which dogs have no handler" is the question the summary tile
        // raises and a list of handler names cannot answer it.
        if ($handlerId === 'unassigned') {
            $query->whereNull('handler_id');
        } elseif ($handlerId) {
            $query->where('handler_id', $handlerId);
        }
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('breed', 'like', "%{$search}%")
                    ->orWhere('registration_number', 'like', "%{$search}%");
            });
        }

        $dogs = (clone $query)
            ->orderBy('name')
            ->paginate(15)
            ->through(fn (K9Dog $dog) => $this->toRow($dog));

        $summary = [
            'total' => K9Dog::count(),
            'active' => K9Dog::where('status', 'active')->count(),
            'on_patrol' => K9Dog::where('status', 'on_patrol')->count(),
            'unassigned' => K9Dog::whereNull('handler_id')->count(),
            'certifications_expiring' => K9Certification::expiringWithin(60)->count(),
        ];

        return Inertia::render('K9/Dogs', [
            'dogs' => $dogs,
            'filters' => [
                'status' => $status,
                'handler_id' => $handlerId,
                'search' => $search,
            ],
            'summary' => $summary,
            'handlers' => K9Handler::orderBy('name')->get(['id', 'name']),
            'statuses' => K9Dog::STATUSES,
            'sexes' => K9Dog::SEXES,
            'certificationTypes' => K9Certification::TYPES,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $dog = K9Dog::create($this->validateData($request) + ['created_by' => $request->user()?->id]);

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess("{$dog->name} added to the roster.");
    }

    public function update(Request $request, K9Dog $dog): \Illuminate\Http\RedirectResponse
    {
        $dog->update($this->validateData($request));

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess("{$dog->name} updated.");
    }

    public function destroy(K9Dog $dog): \Illuminate\Http\RedirectResponse
    {
        $name = $dog->name;
        $dog->delete();

        return redirect()
            ->route('admin.business-dev.k9.dogs')
            ->withSuccess("{$name} removed from the roster.");
    }

    /**
     * The row shape the roster renders. A field added here reaches the table
     * and the edit dialog at once.
     *
     * @return array<string, mixed>
     */
    private function toRow(K9Dog $dog): array
    {
        return [
            'id' => $dog->id,
            'name' => $dog->name,
            'breed' => $dog->breed,
            'registration_number' => $dog->registration_number,
            'sex' => $dog->sex,
            'status' => $dog->status,
            'handler_id' => $dog->handler_id,
            'handler' => $dog->handler?->name,
            'dob' => optional($dog->dob)->toDateString(),
            'joined_at' => optional($dog->joined_at)->toDateString(),
            'notes' => $dog->notes,
            'certifications' => $dog->certifications->map(fn (K9Certification $certification) => [
                'id' => $certification->id,
                'name' => $certification->name,
                'issued_at' => optional($certification->issued_at)->toDateString(),
                'expires_at' => optional($certification->expires_at)->toDateString(),
                'notes' => $certification->notes,
            ])->values(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validateData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'breed' => ['nullable', 'string', 'max:255'],
            'registration_number' => ['nullable', 'string', 'max:100'],
            'sex' => ['nullable', 'string', Rule::in(K9Dog::SEXES)],
            'status' => ['required', 'string', Rule::in(K9Dog::STATUSES)],
            'handler_id' => ['nullable', 'integer', 'exists:k9_handlers,id'],
            'dob' => ['nullable', 'date'],
            'joined_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);
    }
}
