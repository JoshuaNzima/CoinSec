import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { ShiftPatternRow } from '../patternTypes';

/**
 * The four headline figures above the pattern list.
 *
 * Every value is derived from the list the page already holds - no figure here
 * issues a request of its own, so the cards and the list below them can never
 * disagree (standard S8).
 */
export default function PatternSummaryStats({ patterns }: { patterns: ShiftPatternRow[] }) {
  const activePatterns = patterns.filter((pattern) => pattern.is_active);
  const guardsCovered = new Set(activePatterns.map((pattern) => pattern.guard_id)).size;
  const templatesInUse = new Set(
    activePatterns
      .map((pattern) => pattern.schedule_shift_id)
      .filter((id): id is number => id !== null),
  ).size;
  const needsTemplate = activePatterns.filter((pattern) => pattern.schedule_shift_id === null).length;

  return (
    <StatGrid columns={4}>
      <StatCard
        icon={<IconMapper name="Repeat" size={24} />}
        title="Active Patterns"
        value={activePatterns.length}
        subtitle="Standing shifts the roster builds from"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="Users" size={24} />}
        title="Guards Covered"
        value={guardsCovered}
        subtitle="Guards with an active pattern"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="ClipboardList" size={24} />}
        title="Templates In Use"
        value={templatesInUse}
        subtitle="Shift templates supplying working times"
        color="purple"
      />
      <StatCard
        icon={<IconMapper name="TriangleAlert" size={24} />}
        title="Needs A Template"
        value={needsTemplate}
        subtitle="Patterns that will generate nothing"
        color="amber"
      />
    </StatGrid>
  );
}
