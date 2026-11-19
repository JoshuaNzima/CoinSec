import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import { typeLabel } from '@/lib/incidentTaxonomy';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import type { IncidentRow } from '../incidentTypes';

// ===================================================================
// Incident narrative card (master Wave 3.1, Control Room cluster)
// ===================================================================
// Description, location and type. The old detail page rendered these as three
// hand-rolled `h4`/`p` pairs with their own font and colour classes rather than
// a `CardTitle` and a labelled block, so the three blocks did not line up with
// the two beside them.
//
// The root cause, action plan, escalation brief and resolution summary the
// supervisor brief captures are shown here too when present - the record is one
// row, and the control room reads what the supervisor wrote.
// ===================================================================

export interface IncidentDetailsCardProps {
  incident: IncidentRow;
  incidentMeta: IncidentTaxonomyMeta;
}

/** One labelled block of body copy. */
function DetailBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">{value}</p>
    </div>
  );
}

export default function IncidentDetailsCard({ incident, incidentMeta }: IncidentDetailsCardProps) {
  const cause = incident.cause;
  const actionPlan = incident.action_plan;
  const escalationBrief = incident.escalation_brief;
  const resolutionSummary = incident.resolution_summary;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="FileText" size={20} className="text-coin-500" />
          Incident Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <DetailBlock label="Description" value={incident.description || '\u2014'} />
        <DetailBlock label="Location" value={incident.location || '\u2014'} />
        <DetailBlock label="Type" value={typeLabel(incidentMeta, incident.type)} />
        {cause ? <DetailBlock label="Cause" value={cause} /> : null}
        {actionPlan ? <DetailBlock label="Action Plan" value={actionPlan} /> : null}
        {escalationBrief ? <DetailBlock label="Escalation Brief" value={escalationBrief} /> : null}
        {resolutionSummary ? <DetailBlock label="Resolution" value={resolutionSummary} /> : null}
      </CardContent>
    </Card>
  );
}
