import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { severityLabel, statusLabel } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import {
  formatIncidentDateTime,
  incidentAssignedName,
  incidentClientName,
  incidentGuardEmployeeId,
  incidentGuardName,
  incidentReporterName,
  incidentResolvedByName,
  incidentSeverityClasses,
  incidentSiteName,
  incidentStatusClasses,
} from '../incidentDisplay';
import type { IncidentRow } from '../incidentTypes';

// ===================================================================
// Incident information card (master Wave 3.1, Control Room cluster)
// ===================================================================
// Who reported it, who owns it, where it is and when it closed. The old detail
// page read `incident.assigned_to?.name` and `incident.client_site?.name`
// directly, which is why the two keys the Eloquent probe shows as relation
// objects - and the twin spellings it can emit - are funnelled through the
// display helpers here rather than re-derived.
// ===================================================================

export interface IncidentInfoCardProps {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
}

/** One label/value row. */
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
      <span className="min-w-0 break-words text-right text-sm font-medium text-gray-900 dark:text-gray-100">
        {value}
      </span>
    </div>
  );
}

export default function IncidentInfoCard({ incident, incidentMeta }: IncidentInfoCardProps) {
  const guardName = incidentGuardName(incident);
  const guardEmployeeId = incidentGuardEmployeeId(incident);
  const guard = guardEmployeeId ? `${guardName} (${guardEmployeeId})` : guardName;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="Info" size={20} className="text-coin-500" />
          Incident Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={incidentSeverityClasses(incident.severity)}>
            {severityLabel(incidentMeta, incident.severity)}
          </Badge>
          <Badge className={incidentStatusClasses(incident.status)}>
            {statusLabel(incidentMeta, incident.status)}
          </Badge>
          {incident.escalation_level > 0 ? (
            <Badge variant="destructive" className="gap-1">
              <IconMapper name="TrendingUp" size={12} />
              Level {incident.escalation_level}
            </Badge>
          ) : null}
        </div>

        <div className="space-y-3">
          <InfoRow label="Reporter" value={incidentReporterName(incident)} />
          <InfoRow label="Assigned To" value={incidentAssignedName(incident)} />
          <InfoRow label="Guard" value={guard} />
          <InfoRow label="Client" value={incidentClientName(incident)} />
          <InfoRow label="Site" value={incidentSiteName(incident)} />
          <InfoRow label="Created" value={formatIncidentDateTime(incident.created_at)} />
          {incident.resolved_at ? (
            <InfoRow
              label="Resolved"
              value={`${formatIncidentDateTime(incident.resolved_at)} - ${incidentResolvedByName(incident)}`}
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
