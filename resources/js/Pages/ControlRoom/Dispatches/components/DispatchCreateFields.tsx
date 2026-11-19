import React from 'react';
import { Input } from '@/Components/ui/input';
import { Textarea } from '@/Components/ui/textarea';
import { Label } from '@/Components/ui/label';
import { vehicleModel } from '../dispatchDisplay';
import { DispatchNumberField, DispatchSelect, FieldError, type FieldOption } from './DispatchFormControls';
import type {
  CreateDispatchFormBinding,
  DispatchDriverOption,
  DispatchSiteOption,
  DispatchVehicleOption,
} from '../dispatchTypes';

// ===================================================================
// New dispatch fields (master Wave 3.1, Control Room cluster)
// ===================================================================
// The eight-field body of the create dialog, lifted out of the dialog so both
// files sit under the ~150-line guidance the cluster standard sets. It binds to
// a slice of the Inertia form rather than owning one, which is what lets the
// dialog keep the submit and this file keep only the fields (contract 3.3).
// ===================================================================

/** The id-and-label rows a select is built from. */
function toOptions(rows: ReadonlyArray<{ id: number; label: string }>): FieldOption[] {
  return rows.map((row) => ({ id: row.id, label: row.label }));
}

export interface DispatchCreateFieldsProps {
  form: CreateDispatchFormBinding;
  vehicles: DispatchVehicleOption[];
  drivers: DispatchDriverOption[];
  sites: DispatchSiteOption[];
}

export default function DispatchCreateFields({ form, vehicles, drivers, sites }: DispatchCreateFieldsProps) {
  const { data, setData, errors } = form;

  const vehicleOptions = toOptions(
    vehicles.map((vehicle) => ({
      id: vehicle.id,
      label: [vehicle.tag, vehicleModel(vehicle)].filter(Boolean).join(' '),
    })),
  );
  const driverOptions = toOptions(drivers.map((driver) => ({ id: driver.id, label: driver.name })));
  const siteOptions = toOptions(sites.map((site) => ({ id: site.id, label: site.name })));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <DispatchSelect
        id="vehicle_id"
        label="Vehicle"
        value={data.vehicle_id}
        options={vehicleOptions}
        placeholder="Select vehicle"
        required
        error={errors.vehicle_id}
        onChange={(value) => setData('vehicle_id', value)}
      />
      <DispatchSelect
        id="driver_id"
        label="Driver"
        value={data.driver_id}
        options={driverOptions}
        placeholder="Select driver"
        required
        error={errors.driver_id}
        onChange={(value) => setData('driver_id', value)}
      />
      <DispatchSelect
        id="origin_site_id"
        label="Origin"
        value={data.origin_site_id}
        options={siteOptions}
        placeholder="—"
        onChange={(value) => setData('origin_site_id', value)}
      />
      <DispatchSelect
        id="destination_site_id"
        label="Destination"
        value={data.destination_site_id}
        options={siteOptions}
        placeholder="—"
        onChange={(value) => setData('destination_site_id', value)}
      />
      <DispatchNumberField
        id="odometer_out"
        label="Odometer Out"
        value={data.odometer_out}
        min={0}
        error={errors.odometer_out}
        onChange={(value) => setData('odometer_out', value)}
      />
      <DispatchNumberField
        id="fuel_level_out"
        label="Fuel Level Out (%)"
        value={data.fuel_level_out}
        min={0}
        max={100}
        error={errors.fuel_level_out}
        onChange={(value) => setData('fuel_level_out', value)}
      />
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="purpose">Purpose</Label>
        <Input id="purpose" value={data.purpose} onChange={(event) => setData('purpose', event.target.value)} />
        <FieldError message={errors.purpose} />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="notes_out">Notes</Label>
        <Textarea
          id="notes_out"
          rows={3}
          value={data.notes_out}
          onChange={(event) => setData('notes_out', event.target.value)}
        />
      </div>
    </div>
  );
}
