import { safeRoute } from '@/utils/route';

/** Every route the Roster Planner links to, fetches or posts to, resolved once. */
export const plannerRoutes = {
  index: (): string => safeRoute('control-room.roster.planner.index'),
  suggestions: (): string => safeRoute('control-room.roster.planner.suggestions'),
  storeSchedule: (): string => safeRoute('control-room.roster.planner.schedules.store'),
  destroySchedule: (scheduleId: number): string => safeRoute('control-room.roster.planner.schedules.destroy', scheduleId),
  storeGroup: (): string => safeRoute('control-room.roster.planner.groups.store'),
  updateGroup: (groupId: number): string => safeRoute('control-room.roster.planner.groups.update', groupId),
  destroyGroup: (groupId: number): string => safeRoute('control-room.roster.planner.groups.destroy', groupId),
  saveRequirements: (siteId: number): string => safeRoute('control-room.roster.planner.sites.requirements', siteId),
  generate: (): string => safeRoute('control-room.roster.planner.generate'),
  repairBinding: (): string => safeRoute('control-room.roster.planner.binding.repair'),
} as const;
