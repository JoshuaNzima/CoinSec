import React from 'react';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import type { ScanOrigin } from '@/types/scanTags';

/** The label and icon each origin renders with - never a glyph or emoji. */
const ORIGIN_META: Record<ScanOrigin, { label: string; icon: string }> = {
  site: { label: 'Site scan', icon: 'Building2' },
  checkpoint: { label: 'Checkpoint patrol', icon: 'MapPin' },
};

interface ScanOriginBadgeProps {
  origin: ScanOrigin;
  /** A compact variant drops the label for table rows that are tight. */
  compact?: boolean;
  className?: string;
}

/**
 * Marks whether a scan came from a site QR code or a patrol checkpoint.
 *
 * Site scans and checkpoint patrols are otherwise indistinguishable in the
 * table, which is why the badge carries both an icon and a label.
 */
export function ScanOriginBadge({ origin, compact = false, className = '' }: ScanOriginBadgeProps) {
  const meta = ORIGIN_META[origin] ?? ORIGIN_META.checkpoint;

  return (
    <Badge variant={origin === 'site' ? 'secondary' : 'outline'} className={className}>
      <IconMapper name={meta.icon} size={12} className="mr-1 shrink-0" />
      <span className="truncate">{compact ? meta.label.split(' ')[0] : meta.label}</span>
    </Badge>
  );
}

export default ScanOriginBadge;
