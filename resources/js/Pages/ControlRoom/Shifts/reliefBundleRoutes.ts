import { safeRoute } from '@/utils/route';

export const reliefBundleRoutes = {
  store: (): string => safeRoute('control-room.roster.bundles.store'),
  update: (bundleId: number): string => safeRoute('control-room.roster.bundles.update', bundleId),
  destroy: (bundleId: number): string => safeRoute('control-room.roster.bundles.destroy', bundleId),
} as const;
