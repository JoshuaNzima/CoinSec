// ===================================================================
// getNavConfig — role-based section dispatcher
// Replaces the monolithic ~700-line function with modular section builders.
// ===================================================================

import { LayoutContext, NavSection } from './config';
import {
  getSuperAdminSections,
  getAdminSections,
  getControlRoomSections,
  getFinanceSections,
  getHrSections,
  getOperationsSections,
  getAssetsSections,
  getSupervisorSections,
  getZoneCommanderSections,
  getClientSections,
  getBusinessDevSections,
  getTrainingSections,
  getFrontDeskSections,
  getMarketingSections,
  getTaskTrackerSections,
} from './sections';

/**
 * Get navigation config filtered by user's roles/permissions.
 * The single source of truth for all role-based navigation.
 * Dispatches to per-module section builders based on user roles.
 */
export function getNavConfig(ctx: LayoutContext): NavSection[] {
  const { roles, isSuperAdmin } = ctx;

  const sections: NavSection[] = [];

  // ============================
  // SUPER ADMIN — always first if applicable
  // ============================
  if (isSuperAdmin) {
    sections.push(...getSuperAdminSections(ctx));
  }

  // ============================
  // ADMIN (non-client)
  // ============================
  if (roles.includes('admin')) {
    sections.push(...getAdminSections(ctx));
  }

  // ============================
  // CONTROL ROOM
  // ============================
  if (roles.includes('control_room_operator') || roles.includes('operations_officer')) {
    sections.push(...getControlRoomSections(ctx));
  }

  // ============================
  // FINANCE
  // ============================
  if (roles.some((r) => ['finance_officer', 'accountant', 'finance', 'accounting', 'finance_manager'].includes(r))) {
    sections.push(...getFinanceSections(ctx));
  }

  // ============================
  // HR
  // ============================
  if (roles.some((r) => ['hr', 'human_resources', 'hr_manager'].includes(r))) {
    sections.push(...getHrSections(ctx));
  }

  // ============================
  // OPERATIONS
  // ============================
  if (roles.includes('operations_manager')) {
    sections.push(...getOperationsSections(ctx));
  }

  // ============================
  // ASSET MANAGEMENT
  // ============================
  if (roles.some((r) => ['asset_manager', 'assets_manager'].includes(r))) {
    sections.push(...getAssetsSections(ctx));
  }

  // ============================
  // SUPERVISOR
  // ============================
  if (roles.some((r) => ['supervisor', 'sergeant'].includes(r))) {
    sections.push(...getSupervisorSections(ctx));
  }

  // ============================
  // ZONE COMMANDER
  // ============================
  if (roles.includes('zone_commander')) {
    sections.push(...getZoneCommanderSections(ctx));
  }

  // ============================
  // CLIENT
  // ============================
  if (roles.includes('client')) {
    sections.push(...getClientSections(ctx));
  }

  // ============================
  // BUSINESS DEV
  // ============================
  if (roles.some((r) => ['business_dev', 'business_development', 'bdo'].includes(r))) {
    sections.push(...getBusinessDevSections(ctx));
  }

  // ============================
  // TRAINING
  // ============================
  if (roles.some((role) => ['trainer', 'training'].includes(role))) {
    sections.push(...getTrainingSections(ctx));
  }

  // ============================
  // FRONT DESK / ASSISTANT
  // ============================
  if (roles.some((r) => ['front_desk', 'assistant'].includes(r))) {
    sections.push(...getFrontDeskSections(ctx));
  }

  // ============================
  // MARKETING
  // ============================
  if (roles.includes('marketing')) {
    sections.push(...getMarketingSections(ctx));
  }

  // ============================
  // TASK TRACKER
  // ============================
  if (roles.some((r) => ['task_tracker', 'task_manager'].includes(r))) {
    sections.push(...getTaskTrackerSections(ctx));
  }

  return sections;
}
