// ===================================================================
// Navigation — barrel entry point
// This file re-exports everything from the navigation/ directory
// for backward compatibility with existing imports.
// ===================================================================

export type { NavItem, NavSection, LayoutContext, LayoutShellConfig } from '@/config/navigation/config';
export { route, safeRoute, badgeFromCounter, numericBadge } from '@/config/navigation/config';
export { getLayoutConfig, getProfileRoute, getRoleDisplay, getAIContext } from '@/config/navigation/layout';
export { getNavConfig } from '@/config/navigation/getNavConfig';
