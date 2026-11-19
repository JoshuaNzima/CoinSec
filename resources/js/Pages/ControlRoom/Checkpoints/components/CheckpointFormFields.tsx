import React from 'react';
import IconMapper from '@/Components/IconMapper';
import type { CheckpointFormBinding, CheckpointSiteOption, CheckpointType } from '../checkpointTypes';

/** The label style every field in this form wears, dark twin included. */
const LABEL_CLASS = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';

/** The control style every input and select in this form wears. */
const FIELD_CLASS =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100';

/** The default scan radius the controller falls back to, reused for an empty input. */
const DEFAULT_SCAN_RADIUS_METERS = 50;

/**
 * The "Use my location" button plus the coordinate it resolved to.
 *
 * Shared by the create and edit forms; the checked value is only rendered once
 * both coordinates are present, because a single coordinate is not a fix.
 */
function LocationAssist({
  form,
  geoLoading,
  geoError,
  onUseCurrentLocation,
}: {
  form: CheckpointFormBinding;
  geoLoading: boolean;
  geoError: string | null;
  onUseCurrentLocation: () => void;
}) {
  const hasFix = Boolean(form.data.latitude && form.data.longitude);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onUseCurrentLocation}
        disabled={geoLoading}
        className="flex items-center gap-1 rounded-md border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-60 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        <IconMapper name="MapPin" size={12} />
        {geoLoading ? 'Locating…' : 'Use my location'}
      </button>
      {hasFix && (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {Number(form.data.latitude).toFixed(4)}, {Number(form.data.longitude).toFixed(4)}
        </span>
      )}
      {geoError && <span className="text-xs text-red-500">{geoError}</span>}
    </div>
  );
}

export interface CheckpointFormFieldsProps {
  /** The form to bind to - the create form or the edit form, not both. */
  form: CheckpointFormBinding;
  /** The sites selectable into a checkpoint. */
  sites: CheckpointSiteOption[];
  /** `create` fills the name/coordinate hints; `edit` leaves them blank. */
  mode: 'create' | 'edit';
  geoLoading: boolean;
  geoError: string | null;
  onUseCurrentLocation: () => void;
}

/**
 * The field body shared by the create and edit checkpoint dialogs.
 *
 * The two dialogs differed only in their placeholder text and their mode label,
 * yet the page carried two near-identical copies of every field. Binding both to
 * this one body means a field can never drift between them, and the location
 * assist is written once.
 */
export default function CheckpointFormFields({
  form,
  sites,
  mode,
  geoLoading,
  geoError,
  onUseCurrentLocation,
}: CheckpointFormFieldsProps) {
  const isCreate = mode === 'create';

  return (
    <>
      <div>
        <label className={LABEL_CLASS}>Site *</label>
        <select
          className={FIELD_CLASS}
          value={form.data.client_site_id}
          onChange={(event) => form.setData('client_site_id', event.target.value)}
        >
          <option value="">Select a site...</option>
          {sites.map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
              {site.client_name ? ` (${site.client_name})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className={LABEL_CLASS}>Name *</label>
        <input
          type="text"
          className={FIELD_CLASS}
          value={form.data.name}
          onChange={(event) => form.setData('name', event.target.value)}
          placeholder={isCreate ? 'e.g., Main Entrance, Parking Lot A' : undefined}
        />
      </div>

      <div>
        <label className={LABEL_CLASS}>Type *</label>
        <select
          className={FIELD_CLASS}
          value={form.data.type}
          onChange={(event) => form.setData('type', event.target.value as CheckpointType)}
        >
          <option value="qr">QR Code</option>
          <option value="nfc">NFC Tag</option>
        </select>
      </div>

      <div>
        <label className={LABEL_CLASS}>Description</label>
        <textarea
          className={FIELD_CLASS}
          value={form.data.description}
          onChange={(event) => form.setData('description', event.target.value)}
          rows={2}
          placeholder={isCreate ? 'Optional description' : undefined}
        />
      </div>

      <div>
        <label className={LABEL_CLASS}>Scan Radius (m)</label>
        <input
          type="number"
          className={FIELD_CLASS}
          value={form.data.scan_radius_meters}
          onChange={(event) => {
            const parsed = parseInt(event.target.value, 10);
            form.setData('scan_radius_meters', Number.isNaN(parsed) ? DEFAULT_SCAN_RADIUS_METERS : parsed);
          }}
          min={1}
          max={1000}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-4">
        <div>
          <label className={LABEL_CLASS}>Latitude</label>
          <input
            type="number"
            step="any"
            className={FIELD_CLASS}
            value={form.data.latitude}
            onChange={(event) => form.setData('latitude', event.target.value)}
            placeholder={isCreate ? '-13.9626' : undefined}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Longitude</label>
          <input
            type="number"
            step="any"
            className={FIELD_CLASS}
            value={form.data.longitude}
            onChange={(event) => form.setData('longitude', event.target.value)}
            placeholder={isCreate ? '33.7741' : undefined}
          />
        </div>
      </div>

      <LocationAssist
        form={form}
        geoLoading={geoLoading}
        geoError={geoError}
        onUseCurrentLocation={onUseCurrentLocation}
      />

      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.data.is_active}
            onChange={(event) => form.setData('is_active', event.target.checked)}
            className="rounded border-gray-300 dark:border-gray-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Active</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.data.requires_photo}
            onChange={(event) => form.setData('requires_photo', event.target.checked)}
            className="rounded border-gray-300 dark:border-gray-600"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">Requires Photo on Scan</span>
        </label>
      </div>
    </>
  );
}
