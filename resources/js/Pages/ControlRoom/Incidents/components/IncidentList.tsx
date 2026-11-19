import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import IconMapper from '@/Components/IconMapper';
import type { IncidentTaxonomyMeta } from '@/types/incidents';
import IncidentCard from './IncidentCard';
import IncidentTableRow from './IncidentTableRow';
import type { IncidentRow } from '../incidentTypes';

// ===================================================================
// Incident list section (master Wave 3.1, Control Room cluster)
// ===================================================================
// A phone card per incident under `lg`, a table at `lg` and up, and an empty
// state that offers a way forward rather than the bare gap the old page left -
// it rendered `incidents.data.map(...)` with no empty branch at all, so an empty
// result was a blank card. Both shapes draw from the same `rows`, so the two
// breakpoints can never disagree about what matched the filter.
// ===================================================================

export interface IncidentListProps {
  rows: IncidentRow[];
  incidentMeta: IncidentTaxonomyMeta;
  /** Whether a filter is narrowing the list, which changes the empty copy. */
  isFiltered: boolean;
  /** Drop the filters that produced an empty result. */
  onClearFilters: () => void;
  /** Open the create dialog from the empty state. */
  onCreate: () => void;
}

export default function IncidentList({
  rows,
  incidentMeta,
  isFiltered,
  onClearFilters,
  onCreate,
}: IncidentListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="ShieldAlert" size={20} className="text-coin-500" />
          Incidents
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState
            title={isFiltered ? 'No incidents match these filters' : 'No incidents yet'}
            description={
              isFiltered
                ? 'Clear the filters to see everything, or widen the search.'
                : 'Incidents reported through the control room appear here.'
            }
            icon={<IconMapper name="ShieldAlert" size={28} />}
            action={
              isFiltered ? (
                <Button variant="outline" onClick={onClearFilters} className="gap-1">
                  <IconMapper name="X" size={16} />
                  Clear filters
                </Button>
              ) : (
                <Button onClick={onCreate} className="gap-1">
                  <IconMapper name="Plus" size={16} />
                  New Incident
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
              {rows.map((incident) => (
                <IncidentCard key={incident.id} incident={incident} incidentMeta={incidentMeta} />
              ))}
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((incident) => (
                    <IncidentTableRow key={incident.id} incident={incident} incidentMeta={incidentMeta} />
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
