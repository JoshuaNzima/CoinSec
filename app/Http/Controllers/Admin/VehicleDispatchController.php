<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\VehicleDispatch;
use App\Models\Vehicle;
use App\Models\Guards\Guard;
use App\Models\Guards\ClientSite;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Carbon\Carbon;

class VehicleDispatchController extends Controller
{
    public function index(): \Inertia\Response
    {
        $open = VehicleDispatch::with(['vehicle', 'driver'])
            ->where('status', 'dispatched')
            ->whereNull('returned_at')
            ->orderByDesc('dispatched_at')
            ->get()
            ->map(function (VehicleDispatch $d) {
                return [
                    'id' => $d->id,
                    'vehicle' => [ 'id' => $d->vehicle?->id, 'tag' => $d->vehicle?->tag, 'make' => $d->vehicle?->make, 'model' => $d->vehicle?->model ],
                    'driver' => [ 'id' => $d->driver?->id, 'name' => $d->driver?->name ],
                    'odometer_out' => $d->odometer_out,
                    'fuel_level_out' => $d->fuel_level_out,
                    'origin_site_id' => $d->origin_site_id,
                    'destination_site_id' => $d->destination_site_id,
                    'dispatched_at' => optional($d->dispatched_at)->toDateTimeString(),
                    'purpose' => $d->purpose,
                ];
            });

        $recent = VehicleDispatch::with(['vehicle', 'driver'])
            ->orderByDesc('created_at')
            ->limit(50)
            ->get()
            ->map(function (VehicleDispatch $d) {
                return [
                    'id' => $d->id,
                    'vehicle' => [ 'id' => $d->vehicle?->id, 'tag' => $d->vehicle?->tag ],
                    'driver' => [ 'id' => $d->driver?->id, 'name' => $d->driver?->name ],
                    'status' => $d->status,
                    'dispatched_at' => optional($d->dispatched_at)->toDateTimeString(),
                    'returned_at' => optional($d->returned_at)->toDateTimeString(),
                ];
            });

        $vehicles = Vehicle::query()
            ->where('status', 'active')
            ->whereNotIn('id', VehicleDispatch::query()
                ->where('status', 'dispatched')
                ->whereNull('returned_at')
                ->select('vehicle_id'))
            ->orderBy('tag')
            ->get(['id','tag','make','model']);
        $drivers = Guard::whereIn('employee_role', ['driver','guard'])->where('status', 'active')->orderBy('name')->get(['id','name']);
        $sites = ClientSite::active()->orderBy('name')->get(['id','name']);

        return Inertia::render('Admin/AssetDispatches', [
            'openDispatches' => $open,
            'recentDispatches' => $recent,
            'vehicles' => $vehicles,
            'drivers' => $drivers,
            'sites' => $sites,
        ]);
    }

    public function store(Request $request): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'vehicle_id' => ['required', Rule::exists('vehicles', 'id')->where('status', 'active')],
            'driver_id' => [
                'required',
                Rule::exists('guards', 'id')
                    ->where('status', 'active')
                    ->whereIn('employee_role', ['driver', 'guard']),
            ],
            'origin_site_id' => ['nullable','exists:client_sites,id'],
            'destination_site_id' => ['nullable','exists:client_sites,id'],
            'odometer_out' => ['nullable','integer','min:0'],
            'fuel_level_out' => ['nullable','integer','min:0','max:100'],
            'purpose' => ['nullable','string','max:500'],
            'notes_out' => ['nullable','string'],
        ]);

        DB::transaction(function () use ($data, $request) {
            $vehicle = Vehicle::query()->lockForUpdate()->findOrFail($data['vehicle_id']);

            if ($vehicle->status !== 'active') {
                throw ValidationException::withMessages([
                    'vehicle_id' => 'This vehicle is not currently available for dispatch.',
                ]);
            }

            $alreadyDispatched = VehicleDispatch::query()
                ->where('vehicle_id', $vehicle->id)
                ->where('status', 'dispatched')
                ->whereNull('returned_at')
                ->exists();

            if ($alreadyDispatched) {
                throw ValidationException::withMessages([
                    'vehicle_id' => 'This vehicle already has an open dispatch.',
                ]);
            }

            if (
                isset($data['odometer_out'])
                && $vehicle->odometer !== null
                && $data['odometer_out'] < $vehicle->odometer
            ) {
                throw ValidationException::withMessages([
                    'odometer_out' => "Odometer out cannot be lower than the vehicle's recorded odometer.",
                ]);
            }

            VehicleDispatch::create(array_merge($data, [
                'status' => 'dispatched',
                'dispatched_at' => Carbon::now(),
                'created_by' => $request->user()?->id,
            ]));

            if (isset($data['odometer_out'])) {
                $vehicle->update(['odometer' => $data['odometer_out']]);
            }
        });

        return redirect()->route('assets.dispatches.index')->withSuccess('Vehicle dispatched.');
    }

    public function returnVehicle(Request $request, VehicleDispatch $dispatch): \Illuminate\Http\RedirectResponse
    {
        $data = $request->validate([
            'odometer_in' => ['nullable','integer','min:0'],
            'fuel_level_in' => ['nullable','integer','min:0','max:100'],
            'notes_in' => ['nullable','string'],
        ]);

        $alreadyClosed = DB::transaction(function () use ($data, $dispatch) {
            $dispatch = VehicleDispatch::query()->lockForUpdate()->findOrFail($dispatch->id);
            if ($dispatch->status !== 'dispatched' || $dispatch->returned_at) {
                return true;
            }

            $vehicle = Vehicle::query()->lockForUpdate()->findOrFail($dispatch->vehicle_id);
            $odometerIn = $data['odometer_in'] ?? null;

            if ($odometerIn !== null && $dispatch->odometer_out !== null && $odometerIn < $dispatch->odometer_out) {
                throw ValidationException::withMessages([
                    'odometer_in' => 'Odometer in cannot be lower than odometer out.',
                ]);
            }

            if ($odometerIn !== null && $vehicle->odometer !== null && $odometerIn < $vehicle->odometer) {
                throw ValidationException::withMessages([
                    'odometer_in' => "Odometer in cannot be lower than the vehicle's recorded odometer.",
                ]);
            }

            $dispatch->update(array_merge($data, [
                'status' => 'returned',
                'returned_at' => Carbon::now(),
            ]));

            if ($odometerIn !== null) {
                $vehicle->update(['odometer' => $odometerIn]);
            }

            return false;
        });

        if ($alreadyClosed) {
            return back()->withError('This dispatch has already been closed.');
        }

        return back()->withSuccess('Vehicle return recorded.');
    }
}
