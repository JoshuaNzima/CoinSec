import { safeRoute } from '@/utils/route';

/** Routes used by the simplified shift-time editor. */
export const shiftRoutes = {
  store: (): string => safeRoute('control-room.shifts.store'),
  update: (shiftId: number): string => safeRoute('control-room.shifts.update', shiftId),
  destroy: (shiftId: number): string => safeRoute('control-room.shifts.destroy', shiftId),
} as const;
