import React from 'react';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import type { SiteGroupQuality } from '@/types/scanTags';

interface ScanQualityRollupProps {
  quality: SiteGroupQuality;
  className?: string;
}

/** Each level's badge tone and icon - the marker is never a glyph. */
const LEVELS: {
  key: keyof SiteGroupQuality;
  label: string;
  icon: string;
  variant: 'success' | 'warning' | 'destructive';
}[] = [
  { key: 'high', label: 'high', icon: 'CheckCircle2', variant: 'success' },
  { key: 'medium', label: 'medium', icon: 'AlertTriangle', variant: 'warning' },
  { key: 'low', label: 'low', icon: 'AlertTriangle', variant: 'destructive' },
];

/**
 * The `12 high · 3 medium · 1 low` rollup, as icons and labels rather than a
 * text marker, so a level is readable at a glance in both themes.
 */
export function ScanQualityRollup({ quality, className = '' }: ScanQualityRollupProps) {
  const present = LEVELS.filter((level) => (quality?.[level.key] ?? 0) > 0);

  if (present.length === 0) {
    return null;
  }

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {present.map((level) => (
        <Badge key={level.key} variant={level.variant}>
          <IconMapper name={level.icon} size={12} className="mr-1 shrink-0" />
          <span>
            {quality[level.key]} {level.label}
          </span>
        </Badge>
      ))}
    </div>
  );
}

export default ScanQualityRollup;
