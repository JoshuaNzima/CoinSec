import React from 'react';
import { format } from 'date-fns';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import ScanOriginBadge from '@/Components/ControlRoom/ScanOriginBadge';
import type { ScanTagDetail } from '@/types/scanTags';

interface ScanDetailBodyProps {
  detail: ScanTagDetail;
}

/** One labelled field. A missing value says so rather than rendering blank. */
function DetailRow({ label, icon, children }: { label: string; icon: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 py-2">
      <IconMapper name={icon} size={16} className="mt-0.5 shrink-0 text-gray-400 dark:text-gray-500" />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
        <div className="mt-0.5 break-words text-sm text-gray-900 dark:text-gray-100">{children}</div>
      </div>
    </div>
  );
}

/** A dash for a field the scan simply does not carry. */
function Empty() {
  return <span className="italic text-gray-400 dark:text-gray-500">Not recorded</span>;
}

function formatScanTime(value: string | null): string {
  if (!value) {
    return '';
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? '' : format(parsed, 'PPp');
}

const QUALITY_VARIANT: Record<string, 'success' | 'warning' | 'destructive'> = {
  high: 'success',
  medium: 'warning',
  low: 'destructive',
};

/**
 * Everything one scan carries, as the control room needs it for an audit: who
 * took it, where, on what device, how good the fix was, and the raw tag
 * payload the scan was written with.
 *
 * The shape comes from `ScanTagDetailResource`, which reproduces the dashboard's
 * own scan-detail payload, so the two drawers cannot disagree about a scan.
 */
export function ScanDetailBody({ detail }: ScanDetailBodyProps) {
  const { location, guard, checkpoint, site, client } = detail;
  const hasCoordinates = location.latitude !== null && location.longitude !== null;
  const geohash = detail.tags?.['geohash'];

  return (
    <div className="divide-y divide-gray-100 dark:divide-gray-800">
      <div className="pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <ScanOriginBadge origin={detail.scan_origin} />
          <Badge variant={QUALITY_VARIANT[location.quality] ?? 'default'}>
            <IconMapper
              name={location.verified ? 'CheckCircle2' : 'AlertTriangle'}
              size={12}
              className="mr-1 shrink-0"
            />
            <span>{location.quality}</span>
          </Badge>
          {location.verified ? (
            <Badge variant="success">
              <IconMapper name="ShieldCheck" size={12} className="mr-1 shrink-0" />
              <span>GPS verified</span>
            </Badge>
          ) : null}
        </div>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
          {formatScanTime(detail.scanned_at) || <Empty />}
        </p>
      </div>

      <div className="py-1">
        <DetailRow label="Scanner" icon="User">
          <span className="font-medium">{guard.name}</span>
          {guard.position ? <span className="text-gray-500 dark:text-gray-400"> · {guard.position}</span> : null}
          {guard.phone ? (
            <div className="mt-0.5 flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
              <IconMapper name="Phone" size={14} className="shrink-0" />
              <span>{guard.phone}</span>
            </div>
          ) : null}
        </DetailRow>

        <DetailRow label="Checkpoint" icon="MapPin">
          <span className="font-medium">{checkpoint.name}</span>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
            {checkpoint.code ? <span>Code {checkpoint.code}</span> : null}
            <span>Type {checkpoint.type}</span>
            <span>Radius {checkpoint.scan_radius_meters}m</span>
          </div>
        </DetailRow>

        <DetailRow label="Site" icon="Building2">
          <span className="font-medium">{site.name}</span>
          {site.address ? <span className="text-gray-500 dark:text-gray-400"> · {site.address}</span> : null}
        </DetailRow>

        <DetailRow label="Client" icon="Briefcase">
          {client.name}
        </DetailRow>

        <DetailRow label="Location" icon="Navigation">
          {hasCoordinates ? (
            <span className="font-mono text-xs">
              {location.latitude?.toFixed(6)}, {location.longitude?.toFixed(6)}
            </span>
          ) : (
            <Empty />
          )}
          {geohash ? (
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <IconMapper name="Hash" size={12} className="shrink-0" />
              <span className="font-mono">{String(geohash)}</span>
            </div>
          ) : null}
        </DetailRow>

        <DetailRow label="Device" icon="Smartphone">
          {detail.device_info ? <span>{detail.device_info}</span> : <Empty />}
        </DetailRow>

        <DetailRow label="Notes" icon="StickyNote">
          {detail.notes ? <span>{detail.notes}</span> : <Empty />}
        </DetailRow>
      </div>

      <details className="pt-3">
        <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-gray-50">
          Raw tag payload
        </summary>
        <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-800 dark:bg-gray-950 dark:text-gray-200">
          {JSON.stringify(detail.tags ?? {}, null, 2)}
        </pre>
      </details>
    </div>
  );
}

export default ScanDetailBody;
