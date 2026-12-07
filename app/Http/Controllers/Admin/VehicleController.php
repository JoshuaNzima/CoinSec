<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\User;
use App\Services\CsvImportService;
use App\Services\HandoverService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class VehicleController extends Controller
{
    public function __construct(
        private readonly HandoverService $handoverService,
    ) {
    }

    public function index(Request $request): \Inertia\Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(Vehicle::STATUSES)],
        ]);
        $query = trim((string) ($filters['q'] ?? ''));
        $status = $filters['status'] ?? null;
        $vehicles = Vehicle::query()
            ->when($query !== '', fn ($q) => $q->where(function ($search) use ($query) {
                $search->where('tag', 'like', "%{$query}%")
                    ->orWhere('make', 'like', "%{$query}%")
                    ->orWhere('model', 'like', "%{$query}%");
            }))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString();
        $openHandovers = $this->handoverService->openForAssetType('vehicle');

        return Inertia::render('Admin/AssetVehicles', [
            'vehicles' => $vehicles,
            'stats' => [
                'total' => Vehicle::count(),
                'active' => Vehicle::where('status', 'active')->count(),
                'maintenance' => Vehicle::where('status', 'maintenance')->count(),
                'retired' => Vehicle::where('status', 'retired')->count(),
                'assigned' => Vehicle::whereNotNull('assigned_to')->count(),
            ],
            'options' => [
                'statuses' => Vehicle::STATUSES,
                'users' => User::orderBy('name')->get(['id','name']),
            ],
            'openHandovers' => $openHandovers,
            'filters' => ['q' => $query, 'status' => $status],
        ]);
    }

    public function importTemplate(): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        return response()->streamDownload(static function (): void {
            $stream = fopen('php://output', 'w');
            if ($stream === false) {
                throw new \RuntimeException('Unable to create the vehicle CSV template.');
            }

            if (fputcsv($stream, ['tag', 'make', 'model', 'year', 'status', 'odometer', 'assigned_to_id', 'notes']) === false) {
                fclose($stream);
                throw new \RuntimeException('Unable to write the vehicle CSV template.');
            }
            fclose($stream);
        }, 'vehicle-import-template.csv', ['Content-Type' => 'text/csv']);
    }

    public function import(Request $request, CsvImportService $csvImporter): \Illuminate\Http\RedirectResponse
    {
        $validatedRequest = $request->validate([
            'file' => ['required', 'file', 'extensions:csv,txt', 'max:2048'],
        ]);
        $records = $csvImporter->read($validatedRequest['file'], ['tag'], [
            'tag', 'make', 'model', 'year', 'status', 'odometer', 'assigned_to_id', 'notes',
        ]);

        $errors = [];
        $rows = [];
        $seenTags = [];
        foreach ($records as $record) {
            $values = $record['values'];
            $data = [
                'tag' => $values['tag'] ?? null,
                'make' => ($values['make'] ?? '') !== '' ? $values['make'] : null,
                'model' => ($values['model'] ?? '') !== '' ? $values['model'] : null,
                'year' => ($values['year'] ?? '') !== '' ? $values['year'] : null,
                'status' => ($values['status'] ?? '') !== '' ? $values['status'] : 'active',
                'odometer' => ($values['odometer'] ?? '') !== '' ? $values['odometer'] : null,
                'assigned_to_id' => ($values['assigned_to_id'] ?? '') !== '' ? $values['assigned_to_id'] : null,
                'notes' => ($values['notes'] ?? '') !== '' ? $values['notes'] : null,
            ];
            $rowValidator = validator($data, [
                'tag' => ['required', 'string', 'max:50'],
                'make' => ['nullable', 'string', 'max:100'],
                'model' => ['nullable', 'string', 'max:100'],
                'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
                'status' => ['required', Rule::in(Vehicle::STATUSES)],
                'odometer' => ['nullable', 'integer', 'min:0'],
                'assigned_to_id' => ['nullable', 'integer', 'exists:users,id'],
                'notes' => ['nullable', 'string'],
            ]);
            if ($rowValidator->fails()) {
                foreach ($rowValidator->errors()->all() as $message) {
                    $errors[] = "Row {$record['line']}: {$message}";
                }
                continue;
            }

            $row = $rowValidator->validated();
            if (isset($seenTags[$row['tag']])) {
                $errors[] = "Row {$record['line']}: tag '{$row['tag']}' is duplicated on row {$seenTags[$row['tag']]} of the CSV.";
                continue;
            }
            $seenTags[$row['tag']] = $record['line'];
            $rows[] = [
                'line' => $record['line'],
                'attributes' => [
                    'tag' => $row['tag'],
                    'make' => $row['make'] ?? null,
                    'model' => $row['model'] ?? null,
                    'year' => $row['year'] ?? null,
                    'status' => $row['status'],
                    'odometer' => $row['odometer'] ?? null,
                    'assigned_to' => $row['assigned_to_id'] ?? null,
                    'notes' => $row['notes'] ?? null,
                ],
            ];
        }

        if ($rows !== []) {
            $tags = array_map(static fn ($row) => $row['attributes']['tag'], $rows);
            $existingTags = Vehicle::whereIn('tag', $tags)->pluck('tag')->all();
            foreach ($rows as $row) {
                if (in_array($row['attributes']['tag'], $existingTags, true)) {
                    $errors[] = "Row {$row['line']}: tag '{$row['attributes']['tag']}' already exists in the fleet.";
                }
            }
        }
        if ($errors !== []) {
            throw ValidationException::withMessages(['file' => implode(' ', $errors)]);
        }

        DB::transaction(function () use ($rows): void {
            foreach ($rows as $row) {
                Vehicle::create($row['attributes']);
            }
        });

        return redirect()->route('assets.vehicles.index')->withSuccess(count($rows) . ' vehicles imported.');
    }

    public function bulkUpdate(Request $request): \Illuminate\Http\RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:vehicles,id'],
            'status' => ['required', Rule::in(Vehicle::STATUSES)],
        ]);
        $updated = Vehicle::whereIn('id', $validated['ids'])
            ->update(['status' => $validated['status'], 'updated_at' => now()]);

        return back()->withSuccess("Updated {$updated} vehicles.");
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        Vehicle::create($data);
        return redirect()->route('assets.vehicles.index')->withSuccess('Vehicle added to fleet.');
    }

    public function update(Request $request, Vehicle $vehicle): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        $vehicle->update($data);
        return redirect()->route('assets.vehicles.index')->withSuccess('Vehicle details updated.');
    }

    public function destroy(Vehicle $vehicle): \Illuminate\Http\RedirectResponse
    {
        $vehicle->delete();
        return redirect()->route('assets.vehicles.index')->withSuccess('Vehicle removed from fleet.');
    }

    public function showJson(Vehicle $vehicle): \Illuminate\Http\JsonResponse
    {
        return response()->json($vehicle);
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'tag' => ['required', 'string', 'max:50', Rule::unique('vehicles', 'tag')->ignore($request->route('vehicle'))],
            'make' => ['nullable','string','max:100'],
            'model' => ['nullable','string','max:100'],
            'year' => ['nullable','integer','min:1900','max:2100'],
            'status' => ['required','in:' . implode(',', Vehicle::STATUSES)],
            'odometer' => ['nullable','integer','min:0'],
            'assigned_to' => ['nullable','integer','exists:users,id'],
            'notes' => ['nullable','string'],
        ]);
    }
}
