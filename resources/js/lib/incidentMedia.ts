// ===================================================================
// Incident media upload helpers (Supervisor Improvement Plan, Phase 5)
// ===================================================================
// Everything the uploader needs to decide what a file is, whether it is
// allowed, and how to show it. Every limit is read from the
// `incidentMeta.media` payload (config/incidents.php), so the client and
// the server validate against the same numbers.
// ===================================================================

import type { IncidentMediaLimits, IncidentMediaType } from '@/types/incidents';

/** One file staged in the uploader, with its caption and preview. */
export interface IncidentUploadItem {
  /** Stable key for React lists and caption index alignment. */
  id: string;
  file: File;
  caption: string;
  /** Object URL for image previews; null for everything else. */
  previewUrl: string | null;
}

export function extensionOf(fileName: string): string {
  const separator = fileName.lastIndexOf('.');

  return separator === -1 ? '' : fileName.slice(separator + 1).toLowerCase();
}

/** Whether the file is one of the accepted video formats, else image. */
export function detectMediaType(file: File, limits: IncidentMediaLimits): IncidentMediaType {
  return limits.video.mimes.includes(extensionOf(file.name)) ? 'video' : 'image';
}

export function mediaTypeLabel(type: IncidentMediaType): string {
  return type === 'video' ? 'Video' : 'Image';
}

/** The `accept` attribute covering both accepted formats. */
export function acceptAttribute(limits: IncidentMediaLimits): string {
  return [...limits.image.mimes, ...limits.video.mimes].map((extension) => `.${extension}`).join(',');
}

export function formatBytes(bytes?: number | null): string {
  const value = typeof bytes === 'number' && bytes > 0 ? bytes : 0;

  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

/** The per-file ceiling for a format, in kilobytes. */
export function maxKilobytesFor(type: IncidentMediaType, limits: IncidentMediaLimits): number {
  return type === 'video' ? limits.video.max_kb : limits.image.max_kb;
}

/** The `size` hint shown under the dropzone. */
export function mediaLimitsHint(limits: IncidentMediaLimits): string {
  return [
    `Images ${limits.image.mimes.join('/')} up to ${limits.image.max_kb / 1024} MB`,
    `video ${limits.video.mimes.join('/')} up to ${limits.video.max_kb / 1024} MB`,
    `at most ${limits.max_per_stage} files per stage`,
  ].join(', ');
}

/**
 * Why a file cannot be uploaded, or null when it can.
 *
 * Mirrors App\Rules\IncidentMediaFile so the user is told about a rejected
 * file before the request is sent, not after.
 */
export function validateUploadFile(file: File, limits: IncidentMediaLimits): string | null {
  const accepted = [...limits.image.mimes, ...limits.video.mimes];
  const extension = extensionOf(file.name);

  if (extension === '' || !accepted.includes(extension)) {
    return `${file.name} is not an accepted file type (${accepted.join(', ')}).`;
  }

  const type = detectMediaType(file, limits);
  const maxKilobytes = maxKilobytesFor(type, limits);

  if (file.size > maxKilobytes * 1024) {
    return `${file.name} is larger than the ${maxKilobytes / 1024} MB ${type} limit.`;
  }

  return null;
}

/** A new upload item, with an image preview when the browser can make one. */
export function createUploadItem(file: File, limits: IncidentMediaLimits): IncidentUploadItem {
  const isImage = detectMediaType(file, limits) === 'image';

  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    file,
    caption: '',
    previewUrl: isImage ? URL.createObjectURL(file) : null,
  };
}

/** Release the object URL behind an item before dropping it. */
export function releaseUploadItem(item: IncidentUploadItem): void {
  if (item.previewUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }
}
