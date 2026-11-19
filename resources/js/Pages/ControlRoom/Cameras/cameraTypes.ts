import type { CameraClientOption, CameraRow, CameraSiteOption } from '../types';

// ===================================================================
// The shapes the camera and NVR payloads actually carry
// ===================================================================
// `Pages/ControlRoom/types.ts` already declares what the *list* pages and their
// forms exchange (`CameraRow`, `CameraSiteOption`, `CameraFormData`,
// `NvrDeviceFormData`). This file adds the two detail payloads and the panel
// data they render, because the four pages this cluster rebuilt were the only
// ones still reading their props untyped:
//
// - `NvrShow.tsx` read `nvr.cameras`, `nvr.public_path` and `nvr.last_sync_at`
//   off an inferred object, so a column the controller stopped sending would
//   have rendered as an empty cell rather than a type error.
// - `Show.tsx` declared `type Camera = any` and then passed the same value to
//   the player, the alerts panel and the recordings table.
//
// Every interface below mirrors one controller method:
// `NvrDeviceController::index` / `show` and `CameraController::show`.
// ===================================================================

/** The statuses `NvrDeviceController` validates and the list filters on. */
export type NvrStatus = 'online' | 'offline' | 'error' | 'disabled';

/** The statuses `CameraController` validates. */
export type CameraStatus = 'online' | 'offline' | 'maintenance' | 'disabled';

/** The device kinds an NVR row may be. */
export type NvrDeviceType = 'nvr' | 'dvr';

/** The camera types the import and add forms offer. */
export type CameraType = 'fixed' | 'dome' | 'ptz' | 'thermal';

/** One NVR device, as `NvrDeviceController::index` serialises it. */
export interface NvrDeviceRow {
  id: number | string;
  name: string;
  device_type: NvrDeviceType | string;
  brand?: string | null;
  model?: string | null;
  public_host: string;
  public_port?: number | null;
  status: NvrStatus | string;
  channel_count: number;
  active_channels: number;
  last_online_at?: string | null;
  site?: CameraSiteOption | null;
  /** The index payload selects only these two columns per camera. */
  cameras?: { id: number | string; status: string }[];
}

/** One NVR device as the detail page loads it, cameras and connection included. */
export interface NvrDeviceDetail extends NvrDeviceRow {
  public_protocol?: string | null;
  public_path?: string | null;
  local_ip?: string | null;
  local_port?: number | null;
  username?: string | null;
  last_sync_at?: string | null;
  notes?: string | null;
  /** `show()` orders these by `nvr_channel` and loads the whole row. */
  cameras: NvrCameraRow[];
}

/** One camera attached to an NVR, as the detail page's channel table reads it. */
export interface NvrCameraRow {
  id: number | string;
  name: string;
  nvr_channel: number;
  status: string;
  type: string;
  stream_url?: string | null;
  location?: string | null;
}

/** The page props `NvrDeviceController::index` sends. */
export interface NvrIndexPageProps {
  nvrs: { data: NvrDeviceRow[] };
  sites: CameraSiteOption[];
  filters: { device_types: string[]; statuses: string[] };
  appliedFilters: {
    client_id?: number | string | null;
    site_id?: number | string | null;
    status?: string | null;
  };
}

/** The page props `NvrDeviceController::show` sends. */
export interface NvrShowPageProps {
  nvr: NvrDeviceDetail;
}

/**
 * The page props `CameraController::index` sends.
 *
 * `sites` is already scoped to the selected client by the controller, and
 * `clients` is the separate company list the camera list filters on.
 */
export interface CameraIndexPageProps {
  cameras: { data: CameraRow[] };
  sites: CameraSiteOption[];
  clients: CameraClientOption[];
  filters: { statuses: string[] };
  appliedFilters: {
    client_id?: number | string | null;
    site_id?: number | string | null;
    status?: string | null;
  };
}

/**
 * One recorded clip, as the camera detail page's table lists it.
 *
 * There is no `duration` column on `camera_recordings` - the table stores the
 * clip's `start_time` and `end_time` and nothing else about its length - so the
 * panel derives the duration from those two rather than reading a value that
 * never arrives.
 */
export interface CameraRecordingRow {
  id: number | string;
  start_time?: string | null;
  end_time?: string | null;
  type?: string | null;
}

/** One alert on a camera, as the detail page's alert list reads it. */
export interface CameraAlertRow {
  id: number | string;
  type?: string | null;
  description?: string | null;
  status?: string | null;
}

/** One camera as `CameraController::show` loads it, with its panels' data. */
export interface CameraDetail extends CameraRow {
  recording_enabled?: boolean | null;
  retention_days?: number | null;
  nvr_channel?: number | null;
  nvr_device?: { id: number | string; name: string } | null;
}

/** The page props `CameraController::show` sends. */
export interface CameraShowPageProps {
  camera: CameraDetail;
  recentRecordings: CameraRecordingRow[];
  activeAlerts: CameraAlertRow[];
}

/** The form fields the import dialog submits to `cameras.nvrs.import`. */
export interface ImportCamerasFormData {
  channels: number[];
  camera_type: CameraType;
  default_location: string;
}

/** What `NvrDeviceController::quickImport` answers with, over JSON. */
export interface QuickImportResult {
  success: boolean;
  imported: number;
  total_channels: number;
  message: string;
}

/** The two ways the import dialog can read its channels. */
export type ImportMode = 'all' | 'selected';
