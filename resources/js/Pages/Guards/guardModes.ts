// ===================================================================
// Guard page mode matrix (Guards Access plan, "Mode Capability Reference")
// ===================================================================
// `MODE_FEATURES` is the single feature-flag matrix for every mode the
// unified Guards page can render in. The page reads it to decide which
// controls to show; the guard list access plan treats it as the source of
// truth, so the keys here must not drift from that table.
// ===================================================================

import type { GuardsMode } from '@/types/guards';

/** Every capability a mode may switch on. */
export interface GuardModeFeatures {
  searchFilter: boolean;
  guardType: boolean;
  sort: boolean;
  viewDetails: boolean;
  quickPresent: boolean;
  quickAbsent: boolean;
  checkIn: boolean;
  checkOut: boolean;
  bulkCheckInOut: boolean;
  bulkCover: boolean;
  assignSite: boolean;
  assignSupervisor: boolean;
  suspendDismiss: boolean;
  addGuard: boolean;
  editGuard: boolean;
  importExport: boolean;
  compliance: boolean;
  scanner: boolean;
}

const VIEW_ONLY_FEATURES: GuardModeFeatures = {
  searchFilter: true,
  guardType: true,
  sort: true,
  viewDetails: true,
  quickPresent: false,
  quickAbsent: false,
  checkIn: false,
  checkOut: false,
  bulkCheckInOut: false,
  bulkCover: false,
  assignSite: false,
  assignSupervisor: false,
  suspendDismiss: false,
  addGuard: false,
  editGuard: false,
  importExport: false,
  compliance: false,
  scanner: false,
};

export const MODE_FEATURES: Record<GuardsMode, GuardModeFeatures> = {
  'view-only': VIEW_ONLY_FEATURES,
  operations: VIEW_ONLY_FEATURES,
  hr: VIEW_ONLY_FEATURES,
  zone: { ...VIEW_ONLY_FEATURES, assignSite: true },
  'attendance-basic': {
    searchFilter: true,
    guardType: true,
    sort: true,
    viewDetails: true,
    quickPresent: true,
    quickAbsent: true,
    checkIn: false,
    checkOut: true,
    bulkCheckInOut: false,
    bulkCover: false,
    assignSite: true,
    assignSupervisor: false,
    suspendDismiss: false,
    addGuard: false,
    editGuard: false,
    importExport: false,
    compliance: false,
    scanner: false,
  },
  'attendance-full': {
    searchFilter: true,
    guardType: true,
    sort: true,
    viewDetails: true,
    quickPresent: true,
    quickAbsent: true,
    checkIn: true,
    checkOut: true,
    bulkCheckInOut: true,
    bulkCover: false,
    assignSite: false,
    assignSupervisor: false,
    suspendDismiss: false,
    addGuard: false,
    editGuard: false,
    importExport: false,
    compliance: false,
    scanner: true,
  },
  'control-room': {
    searchFilter: true,
    guardType: true,
    sort: true,
    viewDetails: true,
    quickPresent: true,
    quickAbsent: true,
    checkIn: false,
    checkOut: true,
    bulkCheckInOut: false,
    bulkCover: true,
    assignSite: true,
    assignSupervisor: true,
    suspendDismiss: true,
    addGuard: true,
    editGuard: true,
    importExport: true,
    compliance: true,
    scanner: false,
  },
  admin: {
    searchFilter: true,
    guardType: true,
    sort: true,
    viewDetails: true,
    quickPresent: true,
    quickAbsent: true,
    checkIn: true,
    checkOut: true,
    bulkCheckInOut: true,
    bulkCover: false,
    assignSite: true,
    assignSupervisor: true,
    suspendDismiss: true,
    addGuard: true,
    editGuard: true,
    importExport: true,
    compliance: true,
    scanner: false,
  },
};

/** The mode's feature flags, for a `mode` that may have arrived undefined. */
export function guardModeFeatures(mode: GuardsMode = 'view-only'): GuardModeFeatures {
  return MODE_FEATURES[mode] ?? MODE_FEATURES['view-only'];
}

/** Which of the extended filters a mode offers, beyond search/status/type/sort. */
export interface GuardFilterVisibility {
  zone: boolean;
  client: boolean;
  supervisor: boolean;
  grade: boolean;
  onDuty: boolean;
}

export function guardFilterVisibility(mode: GuardsMode = 'view-only'): GuardFilterVisibility {
  return {
    zone: mode === 'control-room' || mode === 'admin' || mode === 'zone',
    client: mode === 'control-room',
    supervisor: mode === 'control-room' || mode === 'admin',
    grade: mode === 'view-only' || mode === 'operations' || mode === 'hr',
    onDuty: mode === 'attendance-full' || mode === 'admin',
  };
}

/** The page title and one-line description for a mode. */
export function guardModeCopy(mode: GuardsMode = 'view-only'): { title: string; description: string } {
  switch (mode) {
    case 'admin':
      return { title: 'Guards Directory', description: 'Guard profiles, compliance and performance metrics.' };
    case 'control-room':
      return { title: 'Guards Management', description: 'Control Room guard operations and attendance.' };
    case 'operations':
      return { title: 'Guards', description: 'Review guards and their details within the Operations directory.' };
    case 'zone':
      return { title: 'Guards', description: 'Review and deploy guards assigned to your zone.' };
    case 'hr':
      return { title: 'Guards Directory', description: 'Review guard profiles from the HR employee directory.' };
    case 'attendance-full':
      return { title: 'My Guards', description: 'Check your team in and out, and follow today\u2019s attendance.' };
    case 'attendance-basic':
      return { title: 'Guards', description: 'Mark attendance for the guards in your scope.' };
    default:
      return { title: 'Guards Directory', description: 'The guard list for your scope, read only.' };
  }
}
