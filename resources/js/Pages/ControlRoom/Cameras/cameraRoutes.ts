import { safeRoute } from '@/utils/route';

// ===================================================================
// The route names the camera and NVR surfaces call
// ===================================================================
// Four pages - the camera list, a camera, the NVR list and an NVR - plus their
// dialogs and cards, named every endpoint they reach as a raw route-helper call
// (core 5.1, contract 8.11). `NvrDevices.tsx`, `NvrShow.tsx`, `Show.tsx` and
// `ImportCamerasModal.tsx` each opened with `declare const route: any`, which
// also meant a renamed endpoint could only fail at click time.
//
// Every name is resolved through `safeRoute()` here instead, so a name that
// stops existing returns '#' rather than throwing inside a render, and the
// surface's whole route vocabulary is one list a test can walk.
// ===================================================================

/** A camera or NVR id, as the payloads carry it. */
type Id = number | string;

export const cameraRoutes = {
  // --- Cameras ---------------------------------------------------------
  index: () => safeRoute('control-room.cameras.index'),
  store: () => safeRoute('control-room.cameras.store'),
  show: (cameraId: Id) => safeRoute('control-room.cameras.show', cameraId),
  update: (cameraId: Id) => safeRoute('control-room.cameras.update', cameraId),
  destroy: (cameraId: Id) => safeRoute('control-room.cameras.destroy', cameraId),
  test: (cameraId: Id) => safeRoute('control-room.cameras.test', cameraId),
  restart: (cameraId: Id) => safeRoute('control-room.cameras.restart', cameraId),

  // --- Recordings and alerts ------------------------------------------
  recordings: (cameraId: Id) => safeRoute('control-room.cameras.recordings.index', cameraId),
  downloadRecording: (recordingId: Id) =>
    safeRoute('control-room.cameras.recordings.download', recordingId),
  acknowledgeAlert: (cameraId: Id, alertId: Id) =>
    safeRoute('control-room.cameras.alerts.acknowledge', { camera: cameraId, alert: alertId }),
  resolveAlert: (cameraId: Id, alertId: Id) =>
    safeRoute('control-room.cameras.alerts.resolve', { camera: cameraId, alert: alertId }),

  // --- NVR / DVR devices ----------------------------------------------
  nvrIndex: () => safeRoute('control-room.cameras.nvrs.index'),
  nvrStore: () => safeRoute('control-room.cameras.nvrs.store'),
  nvrShow: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.show', nvrId),
  nvrUpdate: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.update', nvrId),
  nvrDestroy: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.destroy', nvrId),
  nvrTest: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.test', nvrId),
  nvrImport: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.import', nvrId),
  nvrSync: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.sync', nvrId),
  nvrChannels: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.channels', nvrId),
  nvrQuickImport: (nvrId: Id) => safeRoute('control-room.cameras.nvrs.quick-import', nvrId),
};

/**
 * Every route name this surface hands to the browser, in the order the
 * resolver declares them.
 *
 * The surface's feature test walks this list and asserts each name resolves, so
 * a rename that leaves one of these pointing at nothing fails a test rather
 * than a click. Two entries take ids, which the test supplies.
 */
export const CAMERA_ROUTE_NAMES = [
  'control-room.cameras.index',
  'control-room.cameras.store',
  'control-room.cameras.show',
  'control-room.cameras.update',
  'control-room.cameras.destroy',
  'control-room.cameras.test',
  'control-room.cameras.restart',
  'control-room.cameras.recordings.index',
  'control-room.cameras.recordings.download',
  'control-room.cameras.alerts.acknowledge',
  'control-room.cameras.alerts.resolve',
  'control-room.cameras.nvrs.index',
  'control-room.cameras.nvrs.store',
  'control-room.cameras.nvrs.show',
  'control-room.cameras.nvrs.update',
  'control-room.cameras.nvrs.destroy',
  'control-room.cameras.nvrs.test',
  'control-room.cameras.nvrs.import',
  'control-room.cameras.nvrs.sync',
  'control-room.cameras.nvrs.channels',
  'control-room.cameras.nvrs.quick-import',
] as const;
