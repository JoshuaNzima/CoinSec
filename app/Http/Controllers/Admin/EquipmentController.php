<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Equipment;
use App\Models\User;
use App\Services\CsvImportService;
use App\Services\HandoverService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class EquipmentController extends Controller
{
    public function __construct(
        private readonly HandoverService $handoverService,
    ) {
    }

    public function index(Request $request): \Inertia\Response
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'in:' . implode(',', Equipment::STATUSES)],
            'category' => ['nullable', 'string', 'max:100'],
        ]);
        $query = trim((string) ($filters['q'] ?? ''));
        $category = $filters['category'] ?? null;
        $status = $filters['status'] ?? null;
        $equipment = Equipment::query()
            ->when($query !== '', fn ($q) => $q->where(function ($search) use ($query) {
                $search->where('tag', 'like', "%{$query}%")
                    ->orWhere('name', 'like', "%{$query}%")
                    ->orWhere('category', 'like', "%{$query}%");
            }))
            ->when($category !== null && $category !== '', fn ($q) => $q->where('category', $category))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString();
        $openHandovers = $this->handoverService->openForAssetType('equipment');
        $equipmentCategories = DB::table('equipment')
            ->selectRaw("NULLIF(category, '') as category")
            ->addSelect('status', 'assigned_to');
        $categoryStats = DB::query()
            ->fromSub($equipmentCategories, 'equipment_categories')
            ->select('category')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active")
            ->selectRaw('SUM(CASE WHEN assigned_to IS NOT NULL THEN 1 ELSE 0 END) as assigned')
            ->groupBy('category')
            ->orderBy('category')
            ->get()
            ->map(fn ($row) => [
                'category' => $row->category,
                'total' => (int) $row->total,
                'active' => (int) $row->active,
                'assigned' => (int) $row->assigned,
            ]);

        return Inertia::render('Admin/AssetEquipment', [
            'equipment' => $equipment,
            'options' => [
                'statuses' => Equipment::STATUSES,
                'users' => User::orderBy('name')->get(['id','name']),
                'categories' => $categoryStats->pluck('category')
                    ->filter(static fn ($category) => $category !== null && $category !== '')
                    ->values(),
            ],
            'stats' => [
                'total' => Equipment::count(),
                'active' => Equipment::where('status', 'active')->count(),
                'assigned' => Equipment::whereNotNull('assigned_to')->count(),
                'category_count' => $categoryStats->whereNotNull('category')->count(),
            ],
            'categoryStats' => $categoryStats,
            'openHandovers' => $openHandovers,
            'filters' => ['category' => $category, 'q' => $query, 'status' => $status],
        ]);
    }

    public function importTemplate(): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        return response()->streamDownload(static function (): void {
            $stream = fopen('php://output', 'w');
            if ($stream === false) {
                throw new \RuntimeException('Unable to create the equipment CSV template.');
            }

            if (fputcsv($stream, ['tag', 'name', 'category', 'status', 'assigned_to_id', 'notes']) === false) {
                throw new \RuntimeException('Unable to write the equipment CSV template.');
            }
            fclose($stream);
        }, 'equipment-import-template.csv', ['Content-Type' => 'text/csv']);
    }

    public function import(Request $request, CsvImportService $csvImporter): \Illuminate\Http\RedirectResponse
    {
        $validatedRequest = $request->validate([
            'file' => ['required', 'file', 'extensions:csv,txt', 'max:2048'],
        ]);
        $records = $csvImporter->read($validatedRequest['file'], ['tag', 'name'], [
            'tag', 'name', 'category', 'status', 'assigned_to_id', 'notes',
        ]);
        $errors = [];
        $rows = [];
        $seenTags = [];
        foreach ($records as $record) {
            $values = $record['values'];
            $data = [
                'tag' => $values['tag'] ?? null,
                'name' => $values['name'] ?? null,
                'category' => ($values['category'] ?? '') !== '' ? $values['category'] : null,
                'status' => ($values['status'] ?? '') !== '' ? $values['status'] : 'active',
                'assigned_to_id' => ($values['assigned_to_id'] ?? '') !== '' ? $values['assigned_to_id'] : null,
                'notes' => ($values['notes'] ?? '') !== '' ? $values['notes'] : null,
            ];
            $rowValidator = validator($data, [
                'tag' => ['required', 'string', 'max:50'],
                'name' => ['required', 'string', 'max:150'],
                'category' => ['nullable', 'string', 'max:100'],
                'status' => ['required', Rule::in(Equipment::STATUSES)],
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
                    'name' => $row['name'],
                    'category' => $row['category'] ?? null,
                    'status' => $row['status'],
                    'assigned_to' => $row['assigned_to_id'] ?? null,
                    'notes' => $row['notes'] ?? null,
                ],
            ];
        }
        if ($rows !== []) {
            $existingTags = Equipment::whereIn('tag', array_column(array_column($rows, 'attributes'), 'tag'))
                ->pluck('tag')
                ->all();
            foreach ($rows as $row) {
                if (in_array($row['attributes']['tag'], $existingTags, true)) {
                    $errors[] = "Row {$row['line']}: tag '{$row['attributes']['tag']}' already exists in inventory.";
                }
            }
        }
        if ($errors !== []) {
            throw ValidationException::withMessages(['file' => implode(' ', $errors)]);
        }

        DB::transaction(function () use ($rows): void {
            foreach ($rows as $row) {
                Equipment::create($row['attributes']);
            }
        });

        return redirect()->route('assets.equipment.index')->withSuccess(count($rows) . ' equipment items imported.');
    }

    public function bulkUpdate(Request $request): \Illuminate\Http\RedirectResponse
    {
        $action = $request->input('action');
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['required', 'integer', 'distinct', 'exists:equipment,id'],
            'action' => ['required', Rule::in(['status', 'category'])],
            'value' => $action === 'status'
                ? ['required', Rule::in(Equipment::STATUSES)]
                : ['nullable', 'string', 'max:100'],
        ]);

        $updates = $validated['action'] === 'status'
            ? ['status' => $validated['value']]
            : ['category' => $validated['value'] ?? null];
        $updated = Equipment::whereIn('id', $validated['ids'])
            ->update($updates + ['updated_at' => now()]);

        return back()->withSuccess("Updated {$updated} equipment items.");
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        Equipment::create($data);
        return redirect()->route('assets.equipment.index')->withSuccess('Equipment added to inventory.');
    }

    public function update(Request $request, Equipment $equipment): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        $equipment->update($data);
        return redirect()->route('assets.equipment.index')->withSuccess('Equipment details updated.');
    }

    public function destroy(Equipment $equipment): \Illuminate\Http\RedirectResponse
    {
        $equipment->delete();
        return redirect()->route('assets.equipment.index')->withSuccess('Equipment removed from inventory.');
    }

    public function showJson(Equipment $equipment): \Illuminate\Http\JsonResponse
    {
        return response()->json($equipment);
    }

    /**
     * Check inventory availability for compliance items.
     * Returns whether there's available inventory for the given item.
     */
    public function checkInventory(Request $request): \Illuminate\Http\JsonResponse
    {
        $request->validate([
            'item' => ['required', 'string', 'max:100'],
            'type' => ['nullable', 'string', 'in:equipment,uniform'],
        ]);

        $item = $request->input('item');
        $type = $request->input('type', 'equipment');

        // Normalize item name for matching
        $normalizedName = strtolower(trim($item));
        $normalizedCategory = $type === 'uniform' ? 'uniform' : null;

        // Count available equipment in assets (active and not assigned)
        $availableCount = Equipment::where('status', 'active')
            ->where(function ($q) use ($normalizedName, $normalizedCategory, $item) {
                $q->where('name', 'like', "%{$item}%")
                    ->orWhere('category', 'like', "%{$item}%");
                if ($normalizedCategory) {
                    $q->orWhere('category', $normalizedCategory);
                }
            })
            ->whereNull('assigned_to')
            ->count();

        // Count total active equipment matching the item
        $totalCount = Equipment::where('status', 'active')
            ->where(function ($q) use ($normalizedName, $normalizedCategory, $item) {
                $q->where('name', 'like', "%{$item}%")
                    ->orWhere('category', 'like', "%{$item}%");
                if ($normalizedCategory) {
                    $q->orWhere('category', $normalizedCategory);
                }
            })
            ->count();

        // Count how many guards have this equipment issued
        $issuedCount = \App\Models\Guards\Guard::whereJsonContains('equipment_issued', $item)->count();

        // For uniform, count guards with uniform_issued = true
        $uniformIssuedCount = $type === 'uniform'
            ? \App\Models\Guards\Guard::where('uniform_issued', true)->count()
            : 0;

        $hasAvailable = $availableCount > 0;
        $exceedsInventory = ($type === 'uniform' ? $uniformIssuedCount : $issuedCount) >= $totalCount && $totalCount > 0;

        return response()->json([
            'item' => $item,
            'type' => $type,
            'available_count' => $availableCount,
            'total_count' => $totalCount,
            'issued_count' => $type === 'uniform' ? $uniformIssuedCount : $issuedCount,
            'has_available' => $hasAvailable,
            'exceeds_inventory' => $exceedsInventory,
            'needs_creation' => $totalCount === 0 || $exceedsInventory,
        ]);
    }

    /**
     * Quick-create equipment from compliance check.
     * Creates a new equipment item and returns it for asset manager to manage.
     */
    public function quickCreateFromCompliance(Request $request): \Illuminate\Http\JsonResponse
    {
        $request->validate([
            'item' => ['required', 'string', 'max:100'],
            'type' => ['nullable', 'string', 'in:equipment,uniform'],
            'guard_id' => ['nullable', 'integer', 'exists:guards,id'],
        ]);

        $item = $request->input('item');
        $type = $request->input('type', 'equipment');
        $guardId = $request->input('guard_id');

        // Generate a unique tag
        $tag = 'EQ-' . strtoupper(str_replace(' ', '-', $item)) . '-' . str_pad(Equipment::max('id') + 1, 4, '0', STR_PAD_LEFT);

        // Determine category
        $category = $type === 'uniform' ? 'uniform' : strtolower($item);

        $equipment = Equipment::create([
            'tag' => $tag,
            'name' => $item,
            'category' => $category,
            'status' => 'active',
            'assigned_to' => null,
            'notes' => $guardId ? "Created from guard compliance check (Guard ID: {$guardId})" : 'Created from compliance check',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Equipment added to assets inventory',
            'equipment' => $equipment,
        ]);
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'tag' => ['required', 'string', 'max:50', Rule::unique('equipment', 'tag')->ignore($request->route('equipment'))],
            'name' => ['required','string','max:150'],
            'category' => ['nullable','string','max:100'],
            'status' => ['required','in:' . implode(',', Equipment::STATUSES)],
            'assigned_to' => ['nullable','integer','exists:users,id'],
            'notes' => ['nullable','string'],
        ]);
    }
}
