import React from 'react';
import { Link } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import { severityLabel, typeLabel } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import { incidentAssignedName, incidentReporterName, incidentSeverityClasses, incidentStatusClasses, formatIncidentDate } from '../incidentDisplay';
import { incidentRoutes } from '../incidentRoutes';
import type { IncidentRow } from '../incidentTypes';

// ===================================================================
// One incident, as a phone card (master Wave 3.1, Control Room cluster)
// ===================================================================
// The mobile half of the list - the `sm:hidden`-ish block the old page carried
// inline. Lifted out so the list composes a component per row shape rather than
// nesting both shapes inside one map.
// ===================================================================

export interface IncidentCardProps {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
}

export default function IncidentCard({ incident, incidentMeta }: IncidentCardProps) {
  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-gray-400">#{incident.id}</div>
          <div className="mt-1 break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
            {incident.title}
          </div>
        </div>
        <Badge className={incidentStatusClasses(incident.status)}>
          {incident.status.replace(/_/g, ' ')}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge className={incidentSeverityClasses(incident.severity)}>
          {severityLabel(incidentMeta, incident.severity)}
        </Badge>
        <Badge variant="outline">{typeLabel(incidentMeta, incident.type)}</Badge>
        {incident.escalation_level > 0 && (
          <Badge variant="destructive" className="gap-1">
            <IconMapper name="TrendingUp" size={12} />
            Level {incident.escalation_level}
          </Badge>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-gray-400">Reporter</div>
          <div className="break-words text-gray-700 dark:text-gray-200">{incidentReporterName(incident)}</div>
        </div>
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-gray-400">Assigned</div>
          <div className="break-words text-gray-700 dark:text-gray-200">{incidentAssignedName(incident)}</div>
        </div>
        <div className="min-w-0">
          <div className="text-xs text-gray-500 dark:text-gray-400">Location</div>
          <div className="break-words text-gray-700 dark:text-gray-200">{incident.location || '\u2014'}</div>
        </div>
        <div>
          <div className="text-xs text-gray-500 dark:text-gray-400">Created</div>
          <div className="text-gray-700 dark:text-gray-200">{formatIncidentDate(incident.created_at)}</div>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <Link href={incidentRoutes.show(incident.id)} className="flex-1">
          <Button variant="outline" className="w-full gap-1">
            <IconMapper name="Eye" size={16} />
            View
          </Button>
        </Link>
        <Link href={incidentRoutes.edit(incident.id)} className="flex-1">
          <Button variant="outline" className="w-full gap-1">
            <IconMapper name="Pencil" size={16} />
            Edit
          </Button>
        </Link>
      </div>
    </div>
  );
}
