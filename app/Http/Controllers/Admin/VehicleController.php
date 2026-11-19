<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\User;
use App\Services\HandoverService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class VehicleController extends Controller
{
    public function __construct(
        private readonly HandoverService $handoverService,
    ) {
    }

    public function index(): \Inertia\Response
    {
        $vehicles = Vehicle::orderBy('created_at', 'desc')->paginate(15);
        $openHandovers = $this->handoverService->openForAssetType('vehicle');

        return Inertia::render('Admin/AssetVehicles', [
            'vehicles' => $vehicles,
            'options' => [
                'statuses' => Vehicle::STATUSES,
                'users' => User::orderBy('name')->get(['id','name']),
            ],
            'openHandovers' => $openHandovers,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        Vehicle::create($data);
        return redirect()->route('assets.vehicles.index');
    }

    public function update(Request $request, Vehicle $vehicle): \Illuminate\Http\RedirectResponse
    {
        $data = $this->validateData($request);
        $vehicle->update($data);
        return redirect()->route('assets.vehicles.index');
    }

    public function destroy(Vehicle $vehicle): \Illuminate\Http\RedirectResponse
    {
        $vehicle->delete();
        return redirect()->route('assets.vehicles.index');
    }

    public function showJson(Vehicle $vehicle): \Illuminate\Http\JsonResponse
    {
        return response()->json($vehicle);
    }

    protected function validateData(Request $request): array
    {
        return $request->validate([
            'tag' => ['required','string','max:50'],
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
