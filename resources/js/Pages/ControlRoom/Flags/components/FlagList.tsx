import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import IconMapper from '@/Components/IconMapper';
import FlagCard from './FlagCard';
import FlagTableRow from './FlagTableRow';
import type { FlagRow } from '../flagTypes';

// ===================================================================
// Flags list section (master Wave 3.1, Control Room cluster)
// ===================================================================
// The list section: a phone card per flag under `lg`, a table at `lg` and up,
// and an empty state that offers a way forward rather than the bare centred
// paragraph the old body rendered. Both shapes draw from the same `rows`, so
// the two breakpoints can never disagree about what matched the filter.
// ===================================================================

export interface FlagListProps {
  rows: FlagRow[];
  /** Whether a filter is narrowing the list, which changes the empty copy. */
  isFiltered: boolean;
  onView: (flag: FlagRow) => void;
  /** Drop the filters that produced an empty result. */
  onClearFilters: () => void;
  /** Open the create dialog from the empty state. */
  onCreate: () => void;
}

export default function FlagList({ rows, isFiltered, onView, onClearFilters, onCreate }: FlagListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name="List" size={20} className="text-coin-500" />
          Flags
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <EmptyState
            title={isFiltered ? 'No flags match these filters' : 'No flags yet'}
            description={
              isFiltered
                ? 'Clear the filters to see everything, or widen the search.'
                : 'Flags raised against guards or users appear here.'
            }
            icon={<IconMapper name="Flag" size={28} />}
            action={
              isFiltered ? (
                <Button variant="outline" onClick={onClearFilters} className="gap-1">
                  <IconMapper name="X" size={16} />
                  Clear filters
                </Button>
              ) : (
                <Button onClick={onCreate} className="gap-1">
                  <IconMapper name="Plus" size={16} />
                  New Flag
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
              {rows.map((flag) => (
                <FlagCard key={flag.id} flag={flag} onView={onView} />
              ))}
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Flagged Item</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reporter</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((flag) => (
                    <FlagTableRow key={flag.id} flag={flag} onView={onView} />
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
