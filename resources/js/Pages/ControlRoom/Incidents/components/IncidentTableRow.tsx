import React from 'react';
import { Link } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { TableCell, TableRow } from '@/Components/ui/table';
import IconMapper from '@/Components/IconMapper';
import { severityLabel, typeLabel } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import {
  formatIncidentDate,
  incidentAssignedName,
  incidentReporterName,
  incidentSeverityClasses,
  incidentStatusClasses,
} from '../incidentDisplay';
import { incidentRoutes } from '../incidentRoutes';
import type { IncidentRow } from '../incidentTypes';

// ===================================================================
// One incident, as a table row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The `lg`-and-up half of the list. Types and dates are labelled through the
// taxonomy helpers and the display module rather than the raw enum, so a status
// the config renames reads the same here as it does on the detail page.
// ===================================================================

export interface IncidentTableRowProps {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
}

export default function IncidentTableRow({ incident, incidentMeta }: IncidentTableRowProps) {
  return (
    <TableRow>
      <TableCell className="font-medium text-gray-900 dark:text-gray-100">#{incident.id}</TableCell>
      <TableCell className="max-w-[18rem]">
        <Link
          href={incidentRoutes.show(incident.id)}
          className="font-medium text-gray-900 hover:text-coin-700 dark:text-gray-100 dark:hover:text-coin-200"
        >
          {incident.title}
        </Link>
        <div className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{incident.location || '\u2014'}</div>
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <Badge className={incidentSeverityClasses(incident.severity)}>
            {severityLabel(incidentMeta, incident.severity)}
          </Badge>
          <span className="text-xs text-gray-500 dark:text-gray-400">{typeLabel(incidentMeta, incident.type)}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex flex-wrap items-center gap-1">
          <Badge className={incidentStatusClasses(incident.status)}>
            {incident.status.replace(/_/g, ' ')}
          </Badge>
          {incident.escalation_level > 0 && (
            <Badge variant="destructive" className="gap-1">
              <IconMapper name="TrendingUp" size={12} />
              {incident.escalation_level}
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="text-gray-700 dark:text-gray-200">{incidentReporterName(incident)}</TableCell>
      <TableCell className="text-gray-700 dark:text-gray-200">{incidentAssignedName(incident)}</TableCell>
      <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
        {formatIncidentDate(incident.created_at)}
      </TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-2">
          <Link href={incidentRoutes.show(incident.id)}>
            <Button size="sm" variant="outline" className="gap-1">
              <IconMapper name="Eye" size={14} />
              View
            </Button>
          </Link>
          <Link href={incidentRoutes.edit(incident.id)}>
            <Button size="sm" variant="outline" className="gap-1">
              <IconMapper name="Pencil" size={14} />
              Edit
            </Button>
          </Link>
        </div>
      </TableCell>
    </TableRow>
  );
}
