import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import type { Paginated } from '@/types/reports';

/** One column of an operations log table. */
export interface OperationsLogColumn<Row> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  render: (row: Row) => React.ReactNode;
}

/**
 * A paginated operations log.
 *
 * The incidents log and the downs log differ only in their columns - both are a
 * title, a description, a date, a reporter and a client/site - so they share
 * one table and two column specs rather than two near-identical components.
 *
 * The paginator is read straight off `paginator`: Laravel puts `current_page`
 * and `last_page` at the top level of a `LengthAwarePaginator`, never under a
 * `meta` key. The page name that moves each log is the caller's business - the
 * operations page carries three independent pages, one per table.
 */
export default function OperationsLogTable<Row extends { id: number }>({
  title,
  icon,
  rows,
  paginator,
  onPageChange,
  columns,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  icon: string;
  rows: Row[];
  paginator: Paginated<Row>;
  onPageChange: (page: number) => void;
  columns: OperationsLogColumn<Row>[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconMapper name={icon} size={20} className="text-coin-500" />
          {title}
          {paginator.total > 0 && (
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400">({paginator.total})</span>
          )}
        </CardTitle>
      </CardHeader>

      {rows.length === 0 ? (
        <CardContent>
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            icon={<IconMapper name="Inbox" size={28} />}
          />
        </CardContent>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.align === 'right' ? 'text-right' : undefined}>
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.align === 'right' ? 'text-right' : undefined}>
                      {column.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination
            currentPage={paginator.current_page}
            lastPage={paginator.last_page}
            total={paginator.total}
            perPage={paginator.per_page}
            from={paginator.from ?? undefined}
            to={paginator.to ?? undefined}
            onPageChange={onPageChange}
          />
        </>
      )}
    </Card>
  );
}
