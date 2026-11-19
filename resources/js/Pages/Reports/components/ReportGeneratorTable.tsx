import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/Components/ui/table';
import { EmptyState } from '@/Components/ui/empty-state';
import { generatorColumns, renderGeneratedCell } from './reportColumns';
import type { GeneratedReportRow } from '@/types/reports';

/**
 * The result table under the custom report generator.
 *
 * It renders whatever column set the selected report type declares
 * (`reportColumns.tsx`), so the four report types share one table instead of
 * four near-identical blocks. A type with no column spec renders nothing; a
 * type whose query returned no rows renders an empty state with a way forward
 * rather than a header-only table (design contract 6.2.3, 6.5.2).
 */
export default function ReportGeneratorTable({
  reportType,
  rows,
}: {
  reportType: string;
  rows: GeneratedReportRow[];
}) {
  const columns = generatorColumns(reportType);

  if (columns.length === 0) {
    return null;
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title="No rows for this period"
        description="Widen the date range, or clear the guard and site filters, then generate the report again."
        icon={<IconMapper name="FileSearch" size={28} />}
      />
    );
  }

  return (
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
        {rows.map((row, index) => (
          <TableRow key={index}>
            {columns.map((column) => (
              <TableCell
                key={column.key}
                className={`whitespace-nowrap text-gray-900 dark:text-gray-100 ${
                  column.align === 'right' ? 'text-right tabular-nums' : ''
                }`}
              >
                {renderGeneratedCell(column, row)}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
